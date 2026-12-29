import { ConvexError, v } from "convex/values";
import { Doc } from "./_generated/dataModel";
import {
  internalMutation,
  MutationCtx,
  mutation,
  query,
  QueryCtx,
} from "./_generated/server";
import { todayUtc } from "./dates";
import { getLoanState } from "./loanState";
import { setLoanStatus } from "./notifications";

async function getUserByClerkId(ctx: QueryCtx, clerkId: string) {
  return await ctx.db
    .query("users")
    .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
    .unique();
}

// Returns the signed-in user, or throws. Use it in every protected function.
export async function requireUser(ctx: QueryCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError("You are not signed in.");
  const user = await getUserByClerkId(ctx, identity.subject);
  if (!user || user.deletedAt !== undefined) {
    throw new ConvexError("Your account was not found.");
  }
  return user;
}

export async function requireAdmin(ctx: QueryCtx) {
  const user = await requireUser(ctx);
  if (user.role !== "admin") throw new ConvexError("Only admins can do this.");
  return user;
}

// Listing and borrowing also need a username.
export async function requireUserWithUsername(ctx: QueryCtx) {
  const user = await requireUser(ctx);
  if (!user.username) throw new ConvexError("Choose a username first.");
  return user;
}

// The signed-in user, or null until their record exists.
export const current = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      username: v.optional(v.string()),
      role: v.union(v.literal("user"), v.literal("admin")),
    }),
  ),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const user = await getUserByClerkId(ctx, identity.subject);
    if (!user || user.deletedAt !== undefined) return null;
    return { username: user.username, role: user.role };
  },
});

// Creates or updates the signed-in user. It takes no arguments: the ID and
// email come from the verified Clerk token, never from the browser.
export const syncCurrent = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("You are not signed in.");
    if (!identity.email) {
      throw new ConvexError("The Clerk session token has no email claim.");
    }

    const user = await getUserByClerkId(ctx, identity.subject);
    if (!user) {
      await ctx.db.insert("users", {
        clerkId: identity.subject,
        email: identity.email,
        role: "user",
        isTrustedLender: false,
      });
    } else if (user.deletedAt !== undefined) {
      throw new ConvexError("This account was deleted.");
    } else if (
      user.lastClerkEventAt === undefined &&
      user.email !== identity.email
    ) {
      // Once webhooks arrive they own the email, as this token may be older.
      await ctx.db.patch("users", user._id, { email: identity.email });
    }
    return null;
  },
});

// 3 to 20 letters, numbers and underscores, starting with a letter.
const USERNAME_PATTERN = /^[a-z][a-z0-9_]{2,19}$/;

// A username can be set only once.
export const setUsername = mutation({
  args: { username: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (user.username !== undefined) {
      throw new ConvexError("Your username cannot be changed.");
    }
    const username = args.username.trim().toLowerCase();
    if (!USERNAME_PATTERN.test(username)) {
      throw new ConvexError(
        "Use 3 to 20 letters, numbers or underscores, starting with a letter.",
      );
    }
    const taken = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", username))
      .first();
    if (taken) throw new ConvexError("That username is taken.");

    await ctx.db.patch("users", user._id, { username });
    return null;
  },
});

// Clerk webhook events can arrive twice, late or out of order.
export const upsertFromClerk = internalMutation({
  args: { clerkId: v.string(), email: v.string(), eventAt: v.number() },
  returns: v.null(),
  handler: async (ctx, { clerkId, email, eventAt }) => {
    const user = await getUserByClerkId(ctx, clerkId);
    if (!user) {
      await ctx.db.insert("users", {
        clerkId,
        email,
        role: "user",
        isTrustedLender: false,
        lastClerkEventAt: eventAt,
      });
    } else if (
      user.deletedAt === undefined &&
      eventAt >= (user.lastClerkEventAt ?? 0)
    ) {
      await ctx.db.patch("users", user._id, {
        email,
        lastClerkEventAt: eventAt,
      });
    }
    return null;
  },
});

// Closes the loans that never started. Tools that are out stay on loan.
async function closeUnstartedLoans(
  ctx: MutationCtx,
  loans: Doc<"loans">[],
  status: "declined" | "cancelled",
) {
  const today = todayUtc();
  for (const loan of loans) {
    const state = await getLoanState(ctx, loan, today);
    if (
      state === "pending" ||
      state === "approved" ||
      state === "waiting for return"
    ) {
      await setLoanStatus(ctx, loan, status);
    }
  }
}

// Hides the user and their tools but keeps the rows, so past loans keep their
// details. The email is erased, so they get no more messages.
export const deleteFromClerk = internalMutation({
  args: { clerkId: v.string(), eventAt: v.number() },
  returns: v.null(),
  handler: async (ctx, { clerkId, eventAt }) => {
    const user = await getUserByClerkId(ctx, clerkId);
    if (!user) {
      // Remember the deletion, so a late "created" event cannot add the user.
      await ctx.db.insert("users", {
        clerkId,
        email: "",
        role: "user",
        isTrustedLender: false,
        lastClerkEventAt: eventAt,
        deletedAt: eventAt,
      });
    } else if (user.deletedAt === undefined) {
      await ctx.db.patch("users", user._id, {
        email: "",
        lastClerkEventAt: eventAt,
        deletedAt: eventAt,
      });
      const items = await ctx.db
        .query("items")
        .withIndex("by_ownerId", (q) => q.eq("ownerId", user._id))
        .collect();
      for (const item of items) {
        await ctx.db.patch("items", item._id, { isListed: false });
      }
      const lent = await ctx.db
        .query("loans")
        .withIndex("by_ownerId", (q) => q.eq("ownerId", user._id))
        .collect();
      await closeUnstartedLoans(ctx, lent, "declined");
      const requested = await ctx.db
        .query("loans")
        .withIndex("by_borrowerId", (q) => q.eq("borrowerId", user._id))
        .collect();
      await closeUnstartedLoans(ctx, requested, "cancelled");
    }
    return null;
  },
});
