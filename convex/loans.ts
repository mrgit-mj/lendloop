import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { isValidDate, todayUtc } from "./dates";
import { getLoanState, loanState } from "./loanState";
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

    await ctx.db.insert("loans", {
      itemId: item._id,
      ownerId: item.ownerId,
      borrowerId: user._id,
      startDate: args.startDate,
      endDate: args.endDate,
      status: "pending",
    });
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
    await ctx.db.patch("loans", loan._id, { status: "cancelled" });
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
        };
      }),
    );
  },
});
