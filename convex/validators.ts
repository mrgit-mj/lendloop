import { v } from "convex/values";

// Shared by the schema, the functions and the forms.
export const category = v.union(
  v.literal("power tools"),
  v.literal("garden"),
  v.literal("kitchen"),
  v.literal("camping"),
  v.literal("other"),
);

export const condition = v.union(
  v.literal("like new"),
  v.literal("good"),
  v.literal("worn"),
);

export const loanStatus = v.union(
  v.literal("pending"),
  v.literal("approved"),
  v.literal("declined"),
  v.literal("cancelled"),
  v.literal("returned"),
  v.literal("missed"), // its dates passed while the tool was still out
);

export const notificationType = v.union(
  v.literal("requested"),
  v.literal("approved"),
  v.literal("declined"),
  v.literal("cancelled"),
  v.literal("returned"),
  v.literal("missed"),
  v.literal("overdue"),
);

export const notificationStatus = v.union(
  v.literal("pending"),
  v.literal("sent"),
  v.literal("failed"),
);
