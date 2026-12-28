import { AuthConfig } from "convex/server";
import { env } from "./_generated/server";

// Convex accepts only login tokens issued by this Clerk app.
export default {
  providers: [
    {
      domain: env.CLERK_FRONTEND_API_URL,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
