import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: {
    CLERK_FRONTEND_API_URL: v.string(),
    // Optional so the app runs before the webhook is set up in Clerk.
    CLERK_WEBHOOK_SIGNING_SECRET: v.optional(v.string()),
    // Optional so the app runs without n8n. Notifications then show as failed.
    N8N_WEBHOOK_URL: v.optional(v.string()),
    N8N_WEBHOOK_SECRET: v.optional(v.string()),
    // Signs the calls in the other direction, from n8n to Convex.
    N8N_CALLBACK_SECRET: v.optional(v.string()),
  },
});

export default app;
