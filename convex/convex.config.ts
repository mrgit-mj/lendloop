import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: {
    CLERK_FRONTEND_API_URL: v.string(),
  },
});

export default app;
