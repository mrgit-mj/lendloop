import { ConvexError, v } from "convex/values";
import { mutation, query, QueryCtx } from "./_generated/server";

async function getUserByClerkId(ctx: QueryCtx, clerkId: string) {
  return await ctx.db
    .query("users")
    .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
    .unique();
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
    } else if (user.email !== identity.email) {
      await ctx.db.patch("users", user._id, { email: identity.email });
    }
    return null;
  },
});
