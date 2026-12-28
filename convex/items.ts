import { ConvexError, v } from "convex/values";
import { Id } from "./_generated/dataModel";
import { mutation, MutationCtx, query, QueryCtx } from "./_generated/server";
import { requireUser, requireUserWithUsername } from "./users";
import { category, condition } from "./validators";

function cleanText(value: string, label: string, maxLength: number) {
  const text = value.trim();
  if (!text) throw new ConvexError(`${label} is required.`);
  if (text.length > maxLength) {
    throw new ConvexError(`${label} can have up to ${maxLength} characters.`);
  }
  return text;
}

// Returns the item only to its owner. Others get the same error as for an item
// that does not exist.
async function getOwnItem(ctx: QueryCtx, itemId: Id<"items">) {
  const user = await requireUser(ctx);
  const item = await ctx.db.get("items", itemId);
  if (!item || item.deletedAt !== undefined || item.ownerId !== user._id) {
    throw new ConvexError("Tool not found.");
  }
  return item;
}

async function declineLoans(
  ctx: MutationCtx,
  itemId: Id<"items">,
  status: "pending" | "approved",
) {
  const loans = await ctx.db
    .query("loans")
    .withIndex("by_itemId_and_status", (q) =>
      q.eq("itemId", itemId).eq("status", status),
    )
    .collect();
  for (const loan of loans) {
    await ctx.db.patch("loans", loan._id, { status: "declined" });
  }
}

// An approved loan that has started and was not returned. Dates are in UTC.
async function isBorrowed(ctx: QueryCtx, itemId: Id<"items">) {
  const today = new Date().toISOString().slice(0, 10);
  const approved = await ctx.db
    .query("loans")
    .withIndex("by_itemId_and_status", (q) =>
      q.eq("itemId", itemId).eq("status", "approved"),
    )
    .collect();
  return approved.some((loan) => loan.startDate <= today);
}

const itemFields = {
  name: v.string(),
  category,
  condition,
  description: v.string(),
};

// Adds an item and lists it. The owner is always the signed-in user.
export const create = mutation({
  args: itemFields,
  returns: v.id("items"),
  handler: async (ctx, args) => {
    const user = await requireUserWithUsername(ctx);
    return await ctx.db.insert("items", {
      ownerId: user._id,
      name: cleanText(args.name, "Name", 80),
      category: args.category,
      condition: args.condition,
      description: cleanText(args.description, "Description", 500),
      isListed: true,
    });
  },
});

export const update = mutation({
  args: { itemId: v.id("items"), ...itemFields },
  returns: v.null(),
  handler: async (ctx, args) => {
    const item = await getOwnItem(ctx, args.itemId);
    await ctx.db.patch("items", item._id, {
      name: cleanText(args.name, "Name", 80),
      category: args.category,
      condition: args.condition,
      description: cleanText(args.description, "Description", 500),
    });
    return null;
  },
});

// Removing a listing is always allowed. The item is also deleted if asked,
// unless it is borrowed. Loans that already started are never changed.
export const removeListing = mutation({
  args: { itemId: v.id("items"), deleteItem: v.boolean() },
  returns: v.object({ deleted: v.boolean() }),
  handler: async (ctx, args) => {
    const item = await getOwnItem(ctx, args.itemId);
    await declineLoans(ctx, item._id, "pending");

    const deleted = args.deleteItem && !(await isBorrowed(ctx, item._id));
    if (deleted) await declineLoans(ctx, item._id, "approved");
    await ctx.db.patch("items", item._id, {
      isListed: false,
      ...(deleted && { deletedAt: Date.now() }),
    });
    return { deleted };
  },
});

export const relist = mutation({
  args: { itemId: v.id("items") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const item = await getOwnItem(ctx, args.itemId);
    await ctx.db.patch("items", item._id, { isListed: true });
    return null;
  },
});

// The signed-in user's own items, newest first.
export const listMine = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("items"),
      name: v.string(),
      category,
      condition,
      description: v.string(),
      isListed: v.boolean(),
    }),
  ),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const items = await ctx.db
      .query("items")
      .withIndex("by_ownerId", (q) => q.eq("ownerId", user._id))
      .order("desc")
      .collect();
    return items
      .filter((item) => item.deletedAt === undefined)
      .map(({ _id, name, category, condition, description, isListed }) => ({
        _id,
        name,
        category,
        condition,
        description,
        isListed,
      }));
  },
});
