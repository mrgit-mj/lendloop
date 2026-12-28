import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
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

// Adds an item and lists it. The owner is always the signed-in user.
export const create = mutation({
  args: { name: v.string(), category, condition, description: v.string() },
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
