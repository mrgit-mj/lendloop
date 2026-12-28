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
