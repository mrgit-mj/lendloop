import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Convex adds _id and _creationTime to every row.
export default defineSchema({
  // Copied from Clerk, plus what the user is allowed to do.
  users: defineTable({
    clerkId: v.string(),
    username: v.optional(v.string()), // needed to list or borrow, unique
    email: v.string(), // private, only for notifications
    role: v.union(v.literal("user"), v.literal("admin")),
    isTrustedLender: v.boolean(),
    lastClerkEventAt: v.optional(v.number()), // ignore older webhook events
    deletedAt: v.optional(v.number()),
  })
    .index("by_clerkId", ["clerkId"])
    .index("by_username", ["username"]),

  // The real tool. It is offered to borrowers while isListed is true.
  items: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: v.union(
      v.literal("power tools"),
      v.literal("garden"),
      v.literal("kitchen"),
      v.literal("camping"),
      v.literal("other"),
    ),
    condition: v.union(
      v.literal("like new"),
      v.literal("good"),
      v.literal("worn"),
    ),
    description: v.string(),
    isListed: v.boolean(),
    deletedAt: v.optional(v.number()),
  })
    .index("by_ownerId", ["ownerId"])
    .index("by_isListed_and_category", ["isListed", "category"]),

  // A borrow request, and the loan it becomes once approved.
  loans: defineTable({
    itemId: v.id("items"),
    ownerId: v.id("users"), // copied from the item to look up incoming requests
    borrowerId: v.id("users"),
    startDate: v.string(), // YYYY-MM-DD
    endDate: v.string(), // YYYY-MM-DD, last day of the loan
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("declined"),
      v.literal("cancelled"),
      v.literal("returned"),
    ),
  })
    .index("by_itemId_and_status", ["itemId", "status"])
    .index("by_ownerId", ["ownerId"])
    .index("by_borrowerId", ["borrowerId"])
    .index("by_status_and_endDate", ["status", "endDate"]), // overdue loans

  // One row per message. Looking up the key first stops retries sending twice.
  notifications: defineTable({
    loanId: v.id("loans"),
    type: v.union(
      v.literal("requested"),
      v.literal("approved"),
      v.literal("declined"),
      v.literal("cancelled"),
      v.literal("returned"),
      v.literal("overdue"),
    ),
    key: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("sent"),
      v.literal("failed"),
    ),
    sentAt: v.optional(v.number()),
  })
    .index("by_key", ["key"])
    .index("by_loanId", ["loanId"]),
});
