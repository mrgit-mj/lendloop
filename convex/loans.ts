import { ConvexError, v } from "convex/values";
import { Doc, Id } from "./_generated/dataModel";
import { mutation, MutationCtx, query, QueryCtx } from "./_generated/server";
import { isValidDate, todayUtc } from "./dates";
import { getLoanState, loanState } from "./loanState";
import { getLastEmail, lastEmail, notify, setLoanStatus } from "./notifications";
import { requireUser, requireUserWithUsername } from "./users";

type DateRange = { startDate: string; endDate: string };

// Both the start and end day are part of the loan.
function overlaps(a: DateRange, b: DateRange) {
  return a.startDate <= b.endDate && b.startDate <= a.endDate;
}

// Asks to borrow a listed tool. Several people can request the same dates, but
// dates that are already approved for someone are refused.
export const request = mutation({
  args: { itemId: v.id("items"), startDate: v.string(), endDate: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUserWithUsername(ctx);
    const item = await ctx.db.get("items", args.itemId);
    if (!item || !item.isListed) throw new ConvexError("Tool not found.");
    if (item.ownerId === user._id) {
      throw new ConvexError("You can’t borrow your own tool.");
    }

    if (!isValidDate(args.startDate) || !isValidDate(args.endDate)) {
      throw new ConvexError("Choose a valid start and end date.");
    }
    if (args.startDate < todayUtc()) {
      throw new ConvexError("The start date can’t be in the past.");
    }
    if (args.endDate < args.startDate) {
      throw new ConvexError("The end date can’t be before the start date.");
    }

    const approved = await ctx.db
      .query("loans")
      .withIndex("by_itemId_and_status", (q) =>
        q.eq("itemId", item._id).eq("status", "approved"),
      )
      .collect();
    if (approved.some((loan) => overlaps(loan, args))) {
      throw new ConvexError("The tool is already lent on those dates.");
    }
    const pending = await ctx.db
      .query("loans")
      .withIndex("by_itemId_and_status", (q) =>
        q.eq("itemId", item._id).eq("status", "pending"),
      )
      .collect();
    if (
      pending.some(
        (loan) => loan.borrowerId === user._id && overlaps(loan, args),
      )
    ) {
      throw new ConvexError("You already requested this tool for those dates.");
    }

    const loanId = await ctx.db.insert("loans", {
      itemId: item._id,
      ownerId: item.ownerId,
      borrowerId: user._id,
      startDate: args.startDate,
      endDate: args.endDate,
      status: "pending",
    });
    const loan = await ctx.db.get("loans", loanId);
    if (loan) await notify(ctx, loan, "requested");
    return null;
  },
});

// Borrowers can cancel their own requests while they are pending.
export const cancel = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const user = await requireUser(ctx);
    const loan = await ctx.db.get("loans", loanId);
    if (!loan || loan.borrowerId !== user._id) {
      throw new ConvexError("Request not found.");
    }
    if (loan.status !== "pending") {
      throw new ConvexError("Only pending requests can be cancelled.");
    }
    await setLoanStatus(ctx, loan, "cancelled");
    return null;
  },
});

// Returns the loan only to the tool's owner.
async function getLoanOfOwnItem(ctx: QueryCtx, loanId: Id<"loans">) {
  const user = await requireUser(ctx);
  const loan = await ctx.db.get("loans", loanId);
  if (!loan || loan.ownerId !== user._id) {
    throw new ConvexError("Request not found.");
  }
  return loan;
}

// Approving also declines the pending requests that overlap it, in the same
// transaction, so a tool is never promised twice.
export const approve = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const loan = await getLoanOfOwnItem(ctx, loanId);
    if (loan.status !== "pending") {
      throw new ConvexError("Only pending requests can be approved.");
    }
    if (loan.endDate < todayUtc()) {
      throw new ConvexError("The dates of this request have passed.");
    }
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_itemId_and_status", (q) => q.eq("itemId", loan.itemId))
      .collect();
    const overlapping = loans.filter(
      (other) => other._id !== loan._id && overlaps(other, loan),
    );
    if (overlapping.some((other) => other.status === "approved")) {
      throw new ConvexError("The tool is already lent on those dates.");
    }

    await setLoanStatus(ctx, loan, "approved");
    for (const other of overlapping) {
      if (other.status === "pending") {
        await setLoanStatus(ctx, other, "declined");
      }
    }
    return null;
  },
});

export const decline = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const loan = await getLoanOfOwnItem(ctx, loanId);
    if (loan.status !== "pending") {
      throw new ConvexError("Only pending requests can be declined.");
    }
    await setLoanStatus(ctx, loan, "declined");
    return null;
  },
});

// Only the active loan can be returned. Loans whose dates passed while waiting
// for it become "missed", so the next active loan is one that can still start.
export async function returnLoan(ctx: MutationCtx, loan: Doc<"loans">) {
  const today = todayUtc();
  const state = await getLoanState(ctx, loan, today);
  if (state !== "borrowed" && state !== "overdue") {
    throw new ConvexError("This tool is not out on this loan.");
  }

  await setLoanStatus(ctx, loan, "returned");
  const approved = await ctx.db
    .query("loans")
    .withIndex("by_itemId_and_status", (q) =>
      q.eq("itemId", loan.itemId).eq("status", "approved"),
    )
    .collect();
  for (const waiting of approved) {
    if (waiting.endDate < today) {
      await setLoanStatus(ctx, waiting, "missed");
    }
  }
}

export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    await returnLoan(ctx, await getLoanOfOwnItem(ctx, loanId));
    return null;
  },
});

const MAX_LOANS = 100;

// The signed-in user's own requests, newest first.
export const listMyRequests = query({
  args: { today: v.string() },
  returns: v.array(
    v.object({
      _id: v.id("loans"),
      itemName: v.string(),
      ownerUsername: v.string(),
      startDate: v.string(),
      endDate: v.string(),
      state: loanState,
      lastEmail,
    }),
  ),
  handler: async (ctx, { today }) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrowerId", (q) => q.eq("borrowerId", user._id))
      .order("desc")
      .take(MAX_LOANS);
    return await Promise.all(
      loans.map(async (loan) => {
        const item = await ctx.db.get("items", loan.itemId);
        const owner = await ctx.db.get("users", loan.ownerId);
        return {
          _id: loan._id,
          itemName: item?.name ?? "Unknown tool",
          ownerUsername: owner?.username ?? "unknown",
          startDate: loan.startDate,
          endDate: loan.endDate,
          state: await getLoanState(ctx, loan, today),
          lastEmail: await getLastEmail(ctx, loan._id),
        };
      }),
    );
  },
});

// Requests and loans for the signed-in user's own tools, newest first.
export const listIncoming = query({
  args: { today: v.string() },
  returns: v.array(
    v.object({
      _id: v.id("loans"),
      itemName: v.string(),
      borrowerUsername: v.string(),
      startDate: v.string(),
      endDate: v.string(),
      state: loanState,
      lastEmail,
    }),
  ),
  handler: async (ctx, { today }) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_ownerId", (q) => q.eq("ownerId", user._id))
      .order("desc")
      .take(MAX_LOANS);
    return await Promise.all(
      loans.map(async (loan) => {
        const item = await ctx.db.get("items", loan.itemId);
        const borrower = await ctx.db.get("users", loan.borrowerId);
        return {
          _id: loan._id,
          itemName: item?.name ?? "Unknown tool",
          borrowerUsername: borrower?.username ?? "unknown",
          startDate: loan.startDate,
          endDate: loan.endDate,
          state: await getLoanState(ctx, loan, today),
          lastEmail: await getLastEmail(ctx, loan._id),
        };
      }),
    );
  },
});
