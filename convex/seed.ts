import { ConvexError, v } from "convex/values";
import { Doc, Id } from "./_generated/dataModel";
import { internalMutation, MutationCtx } from "./_generated/server";

// Demo data for development. Internal, so only the CLI can run it:
// npx convex run seed:run '{"username": "your_username"}'
// npx convex run seed:clear
const DEMO_USERNAMES = ["demo_sam", "demo_alex", "demo_kim"];
const YOUR_DEMO_ITEM = "Demo tool added by the seed command.";

async function getUserByUsername(ctx: MutationCtx, username: string) {
  return await ctx.db
    .query("users")
    .withIndex("by_username", (q) => q.eq("username", username))
    .unique();
}

function day(offset: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

// Adds demo neighbors, and connects them to an existing user so that every
// page has something to show. Demo users cannot sign in.
export const run = internalMutation({
  args: { username: v.string() },
  returns: v.null(),
  handler: async (ctx, { username }) => {
    const you = await getUserByUsername(ctx, username.toLowerCase());
    if (!you || you.deletedAt !== undefined) {
      throw new ConvexError("User not found. Choose a username in the app first.");
    }
    if (await getUserByUsername(ctx, DEMO_USERNAMES[0])) {
      throw new ConvexError("Demo data already exists. Run seed:clear first.");
    }

    const addUser = (username: string, fields: Partial<Doc<"users">> = {}) =>
      ctx.db.insert("users", {
        clerkId: `seed_${username}`,
        username,
        email: `${username}@example.com`,
        role: "user",
        isTrustedLender: false,
        ...fields,
      });
    const sam = await addUser("demo_sam", { isTrustedLender: true });
    const alex = await addUser("demo_alex");
    const kim = await addUser("demo_kim", {
      email: "",
      deletedAt: Date.now(),
    });

    const addItem = (
      ownerId: Id<"users">,
      name: string,
      category: Doc<"items">["category"],
      description: string,
      isListed = true,
    ) =>
      ctx.db.insert("items", {
        ownerId,
        name,
        category,
        condition: "good",
        description,
        isListed,
      });
    const drill = await addItem(sam, "Cordless drill", "power tools", "18V, with two batteries.");
    const tent = await addItem(sam, "Four-person tent", "camping", "Waterproof. Pegs included.");
    const trimmer = await addItem(sam, "Hedge trimmer", "garden", "Electric, 50 cm blade.");
    const mixer = await addItem(alex, "Stand mixer", "kitchen", "5 litre bowl with dough hook.");
    await addItem(alex, "Folding ladder", "other", "3 metres, aluminium.");
    const washer = await addItem(kim, "Pressure washer", "garden", "Owner deleted their account.", false);
    const saw = await addItem(you._id, "Circular saw", "power tools", YOUR_DEMO_ITEM);

    const addLoan = (
      itemId: Id<"items">,
      ownerId: Id<"users">,
      borrowerId: Id<"users">,
      start: number,
      end: number,
      status: Doc<"loans">["status"],
    ) =>
      ctx.db.insert("loans", {
        itemId,
        ownerId,
        borrowerId,
        startDate: day(start),
        endDate: day(end),
        status,
      });
    // Late return: demo_alex is overdue, so the next loan missed its dates.
    await addLoan(drill, sam, alex, -7, -5, "approved");
    await addLoan(drill, sam, you._id, -4, -2, "approved");
    // Overdue for the given user.
    await addLoan(tent, sam, you._id, -6, -3, "approved");
    // Finished, borrowed now, and overdue with a deleted owner.
    await addLoan(trimmer, sam, you._id, -12, -10, "returned");
    await addLoan(mixer, alex, sam, 0, 3, "approved");
    await addLoan(washer, kim, alex, -4, -1, "approved");
    // Two overlapping requests for the given user's tool.
    await addLoan(saw, you._id, alex, 2, 4, "pending");
    await addLoan(saw, you._id, sam, 3, 5, "pending");
    return null;
  },
});

// Deletes only demo users, their tools, the seeded tool of the real user, and
// the loans and notifications connected to them.
export const clear = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const loans = new Map<Id<"loans">, Doc<"loans">>();
    const itemIds = new Set<Id<"items">>();
    const userIds: Id<"users">[] = [];

    for (const username of DEMO_USERNAMES) {
      const user = await getUserByUsername(ctx, username);
      if (!user) continue;
      userIds.push(user._id);
      const items = await ctx.db
        .query("items")
        .withIndex("by_ownerId", (q) => q.eq("ownerId", user._id))
        .collect();
      items.forEach((item) => itemIds.add(item._id));
      const borrowed = await ctx.db
        .query("loans")
        .withIndex("by_borrowerId", (q) => q.eq("borrowerId", user._id))
        .collect();
      for (const loan of borrowed) {
        loans.set(loan._id, loan);
        const item = await ctx.db.get("items", loan.itemId);
        if (item?.description === YOUR_DEMO_ITEM) itemIds.add(item._id);
      }
    }
    for (const itemId of itemIds) {
      const itemLoans = await ctx.db
        .query("loans")
        .withIndex("by_itemId_and_status", (q) => q.eq("itemId", itemId))
        .collect();
      itemLoans.forEach((loan) => loans.set(loan._id, loan));
    }

    for (const loanId of loans.keys()) {
      const notifications = await ctx.db
        .query("notifications")
        .withIndex("by_loanId", (q) => q.eq("loanId", loanId))
        .collect();
      for (const { _id } of notifications) {
        await ctx.db.delete("notifications", _id);
      }
      await ctx.db.delete("loans", loanId);
    }
    for (const itemId of itemIds) await ctx.db.delete("items", itemId);
    for (const userId of userIds) await ctx.db.delete("users", userId);
    return null;
  },
});
