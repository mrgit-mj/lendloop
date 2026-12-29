import { Infer, v } from "convex/values";
import { internal } from "./_generated/api";
import { Doc, Id } from "./_generated/dataModel";
import {
  env,
  internalAction,
  internalMutation,
  internalQuery,
  MutationCtx,
  QueryCtx,
} from "./_generated/server";
import { todayUtc } from "./dates";
import { getLoanState } from "./loanState";
import { sign } from "./signature";
import { notificationStatus, notificationType } from "./validators";

type NotificationType = Infer<typeof notificationType>;

// Wait before each retry. Convex does not retry actions by itself.
const RETRY_DELAYS_MS = [10_000, 60_000, 5 * 60_000, 30 * 60_000];
const TIMEOUT_MS = 30_000;

// The owner gets new and cancelled requests, the borrower gets the rest.
function getRecipientId(loan: Doc<"loans">, type: NotificationType) {
  return type === "requested" || type === "cancelled"
    ? loan.ownerId
    : loan.borrowerId;
}

// Saves the notification and schedules the call to n8n in the same transaction
// as the change itself, so neither can happen without the other.
export async function notify(
  ctx: MutationCtx,
  loan: Doc<"loans">,
  type: Exclude<NotificationType, "overdue">,
) {
  const recipient = await ctx.db.get("users", getRecipientId(loan, type));
  if (!recipient || recipient.deletedAt !== undefined) return;

  const key = `${type}:${loan._id}`;
  const existing = await ctx.db
    .query("notifications")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique();
  if (existing) return;
  const notificationId = await ctx.db.insert("notifications", {
    loanId: loan._id,
    type,
    key,
    status: "pending",
  });
  await ctx.scheduler.runAfter(0, internal.notifications.send, {
    notificationId,
    attempt: 0,
  });
}

// The newest email about a loan, shown on its card. No addresses are included.
export const lastEmail = v.union(
  v.null(),
  v.object({
    type: notificationType,
    status: notificationStatus,
    sentAt: v.optional(v.number()),
  }),
);

export async function getLastEmail(
  ctx: QueryCtx,
  loanId: Id<"loans">,
): Promise<Infer<typeof lastEmail>> {
  const notification = await ctx.db
    .query("notifications")
    .withIndex("by_loanId", (q) => q.eq("loanId", loanId))
    .order("desc")
    .first();
  if (!notification) return null;
  const { type, status, sentAt } = notification;
  return { type, status, sentAt };
}

// Changes the status and notifies the other person. Every status change goes
// through here.
export async function setLoanStatus(
  ctx: MutationCtx,
  loan: Doc<"loans">,
  status: Exclude<Doc<"loans">["status"], "pending">,
) {
  await ctx.db.patch("loans", loan._id, { status });
  await notify(ctx, loan, status);
}

const payload = v.object({
  notificationId: v.id("notifications"),
  type: notificationType,
  recipientEmail: v.string(),
  otherUsername: v.string(),
  itemName: v.string(),
  startDate: v.string(),
  endDate: v.string(),
});

// Only the fields n8n needs to write the message.
export const getPayload = internalQuery({
  args: { notificationId: v.id("notifications") },
  returns: v.union(v.null(), payload),
  handler: async (ctx, { notificationId }) => {
    const notification = await ctx.db.get("notifications", notificationId);
    if (!notification || notification.status !== "pending") return null;
    const loan = await ctx.db.get("loans", notification.loanId);
    if (!loan) return null;
    const recipientId = getRecipientId(loan, notification.type);
    const otherId =
      recipientId === loan.ownerId ? loan.borrowerId : loan.ownerId;
    const recipient = await ctx.db.get("users", recipientId);
    const other = await ctx.db.get("users", otherId);
    const item = await ctx.db.get("items", loan.itemId);
    if (!recipient || recipient.deletedAt !== undefined || !item) return null;
    return {
      notificationId,
      type: notification.type,
      recipientEmail: recipient.email,
      otherUsername: other?.username ?? "unknown",
      itemName: item.name,
      startDate: loan.startDate,
      endDate: loan.endDate,
    };
  },
});

export const setStatus = internalMutation({
  args: {
    notificationId: v.id("notifications"),
    status: v.union(v.literal("sent"), v.literal("failed")),
  },
  returns: v.null(),
  handler: async (ctx, { notificationId, status }) => {
    const notification = await ctx.db.get("notifications", notificationId);
    if (!notification || notification.status === "sent") return null;
    await ctx.db.patch("notifications", notificationId, {
      status,
      ...(status === "sent" && { sentAt: Date.now() }),
    });
    return null;
  },
});

// Calls the n8n webhook. n8n answers 2xx only after the message was sent, so
// anything else is retried, then marked as failed.
export const send = internalAction({
  args: { notificationId: v.id("notifications"), attempt: v.number() },
  returns: v.null(),
  handler: async (ctx, { notificationId, attempt }): Promise<null> => {
    const data = await ctx.runQuery(internal.notifications.getPayload, {
      notificationId,
    });
    if (!data) {
      // For example, the recipient deleted their account before a retry.
      await ctx.runMutation(internal.notifications.setStatus, {
        notificationId,
        status: "failed",
      });
      return null;
    }

    const url = env.N8N_WEBHOOK_URL;
    const secret = env.N8N_WEBHOOK_SECRET;
    if (!url || !secret) {
      console.error("N8N_WEBHOOK_URL or N8N_WEBHOOK_SECRET is not set");
      await ctx.runMutation(internal.notifications.setStatus, {
        notificationId,
        status: "failed",
      });
      return null;
    }

    let problem: string;
    try {
      const body = JSON.stringify(data);
      const timestamp = String(Date.now());
      const request = fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-LendLoop-Timestamp": timestamp,
          "X-LendLoop-Signature": await sign(secret, timestamp, body),
        },
        body,
      });
      const timeout = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Timeout")), TIMEOUT_MS),
      );
      const response = await Promise.race([request, timeout]);
      if (response.ok) {
        await ctx.runMutation(internal.notifications.setStatus, {
          notificationId,
          status: "sent",
        });
        return null;
      }
      problem = `n8n answered ${response.status}`;
    } catch {
      problem = "n8n could not be reached";
    }

    const delay = RETRY_DELAYS_MS.at(attempt);
    if (delay === undefined) {
      console.error(`Notification ${notificationId} failed: ${problem}`);
      await ctx.runMutation(internal.notifications.setStatus, {
        notificationId,
        status: "failed",
      });
    } else {
      console.warn(`Notification ${notificationId}: ${problem}, will retry`);
      await ctx.scheduler.runAfter(delay, internal.notifications.send, {
        notificationId,
        attempt: attempt + 1,
      });
    }
    return null;
  },
});

// Returns the overdue loans that still need a reminder today, with a row for
// each one. The key has the date in it, so running this again on the same day
// adds no rows and skips the reminders that were already sent.
export const startOverdueReminders = internalMutation({
  args: {},
  returns: v.array(
    v.object({
      notificationId: v.id("notifications"),
      borrowerEmail: v.string(),
      ownerUsername: v.string(),
      itemName: v.string(),
      endDate: v.string(),
    }),
  ),
  handler: async (ctx) => {
    const today = todayUtc();
    const ended = await ctx.db
      .query("loans")
      .withIndex("by_status_and_endDate", (q) =>
        q.eq("status", "approved").lt("endDate", today),
      )
      .collect();

    const reminders = [];
    for (const loan of ended) {
      // Skips loans that never got the tool because it was returned late.
      if ((await getLoanState(ctx, loan, today)) !== "overdue") continue;
      const borrower = await ctx.db.get("users", loan.borrowerId);
      const owner = await ctx.db.get("users", loan.ownerId);
      const item = await ctx.db.get("items", loan.itemId);
      if (!borrower || borrower.deletedAt !== undefined || !item) continue;

      const key = `overdue:${loan._id}:${today}`;
      const existing = await ctx.db
        .query("notifications")
        .withIndex("by_key", (q) => q.eq("key", key))
        .unique();
      if (existing?.status === "sent") continue;
      const notificationId =
        existing?._id ??
        (await ctx.db.insert("notifications", {
          loanId: loan._id,
          type: "overdue",
          key,
          status: "pending",
        }));
      reminders.push({
        notificationId,
        borrowerEmail: borrower.email,
        ownerUsername: owner?.username ?? "the owner",
        itemName: item.name,
        endDate: loan.endDate,
      });
    }
    return reminders;
  },
});

// Saves the result n8n reports. Reporting twice changes nothing, and a late
// "failed" never replaces "sent".
export const reportReminder = internalMutation({
  args: {
    notificationId: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
  },
  returns: v.boolean(),
  handler: async (ctx, { notificationId, status }) => {
    const id = ctx.db.normalizeId("notifications", notificationId);
    const notification = id && (await ctx.db.get("notifications", id));
    if (!notification || notification.type !== "overdue") return false;
    if (notification.status !== "sent") {
      await ctx.db.patch("notifications", notification._id, {
        status,
        ...(status === "sent" && { sentAt: Date.now() }),
      });
    }
    return true;
  },
});
