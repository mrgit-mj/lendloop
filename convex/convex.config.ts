import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: {
    CLERK_FRONTEND_API_URL: v.string(),
    // Optional so the app runs before the webhook is set up in Clerk.
    CLERK_WEBHOOK_SIGNING_SECRET: v.optional(v.string()),
  },
});

export default app;
