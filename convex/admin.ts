import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { declineLoans } from "./items";
import { returnLoan } from "./loans";
import { getLoanState, loanState } from "./loanState";
import { getLastEmail, lastEmail } from "./notifications";
import { requireAdmin } from "./users";
import { category } from "./validators";

const MAX_ROWS = 100;

// Internal, so the app cannot call it. Run it from a terminal:
// npx convex run admin:makeAdmin '{"username": "..."}'
export const makeAdmin = internalMutation({
  args: { username: v.string() },
  returns: v.null(),
  handler: async (ctx, { username }) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", username.toLowerCase()))
      .unique();
    if (!user || user.deletedAt !== undefined) {
      throw new ConvexError("User not found.");
    }
    await ctx.db.patch("users", user._id, { role: "admin" });
    return null;
  },
});

export const listLoans = query({
  args: { today: v.string() },
  returns: v.array(
    v.object({
      _id: v.id("loans"),
      itemName: v.string(),
      ownerUsername: v.string(),
      borrowerUsername: v.string(),
      startDate: v.string(),
      endDate: v.string(),
      state: loanState,
      lastEmail,
      ownerDeleted: v.boolean(),
    }),
  ),
  handler: async (ctx, { today }) => {
    await requireAdmin(ctx);
    const loans = await ctx.db.query("loans").order("desc").take(MAX_ROWS);
    return await Promise.all(
      loans.map(async (loan) => {
        const item = await ctx.db.get("items", loan.itemId);
        const owner = await ctx.db.get("users", loan.ownerId);
        const borrower = await ctx.db.get("users", loan.borrowerId);
        return {
          _id: loan._id,
          itemName: item?.name ?? "Unknown tool",
          ownerUsername: owner?.username ?? "unknown",
          borrowerUsername: borrower?.username ?? "unknown",
          startDate: loan.startDate,
          endDate: loan.endDate,
          state: await getLoanState(ctx, loan, today),
          lastEmail: await getLastEmail(ctx, loan._id),
          ownerDeleted: owner?.deletedAt !== undefined,
        };
      }),
    );
  },
});

// Admins can close a loan only when its owner is gone and cannot do it.
export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    await requireAdmin(ctx);
    const loan = await ctx.db.get("loans", loanId);
    if (!loan) throw new ConvexError("Loan not found.");
    const owner = await ctx.db.get("users", loan.ownerId);
    if (owner?.deletedAt === undefined) {
      throw new ConvexError("Only the owner can mark this loan as returned.");
    }
    await returnLoan(ctx, loan);
    return null;
  },
});

export const listListings = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("items"),
      name: v.string(),
      category,
      ownerUsername: v.string(),
    }),
  ),
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const items = await ctx.db
      .query("items")
      .withIndex("by_isListed_and_category", (q) => q.eq("isListed", true))
      .take(MAX_ROWS);
    return await Promise.all(
      items.map(async (item) => ({
        _id: item._id,
        name: item.name,
        category: item.category,
        ownerUsername:
          (await ctx.db.get("users", item.ownerId))?.username ?? "unknown",
      })),
    );
  },
});

// Removes the offer only. The item and its approved loans stay.
export const removeListing = mutation({
  args: { itemId: v.id("items") },
  returns: v.null(),
  handler: async (ctx, { itemId }) => {
    await requireAdmin(ctx);
    const item = await ctx.db.get("items", itemId);
    if (!item || !item.isListed) throw new ConvexError("Listing not found.");
    await declineLoans(ctx, item._id, "pending");
    await ctx.db.patch("items", item._id, { isListed: false });
    return null;
  },
});

// Users who have added at least one tool.
export const listLenders = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("users"),
      username: v.string(),
      isTrustedLender: v.boolean(),
    }),
  ),
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").order("desc").take(MAX_ROWS);
    const lenders = [];
    for (const user of users) {
      if (user.deletedAt !== undefined || !user.username) continue;
      const item = await ctx.db
        .query("items")
        .withIndex("by_ownerId", (q) => q.eq("ownerId", user._id))
        .first();
      if (!item) continue;
      lenders.push({
        _id: user._id,
        username: user.username,
        isTrustedLender: user.isTrustedLender,
      });
    }
    return lenders;
  },
});

export const setTrustedLender = mutation({
  args: { userId: v.id("users"), isTrustedLender: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { userId, isTrustedLender }) => {
    await requireAdmin(ctx);
    const user = await ctx.db.get("users", userId);
    if (!user || user.deletedAt !== undefined) {
      throw new ConvexError("User not found.");
    }
    await ctx.db.patch("users", user._id, { isTrustedLender });
    return null;
  },
});
