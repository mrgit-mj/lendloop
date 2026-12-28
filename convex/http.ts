import { verifyWebhook, WebhookEvent } from "@clerk/backend/webhooks";
import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { env, httpAction } from "./_generated/server";

const http = httpRouter();

// Clerk retries any response that is not 2xx.
http.route({
  path: "/clerk-webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const signingSecret = env.CLERK_WEBHOOK_SIGNING_SECRET;
    if (!signingSecret) {
      console.error("CLERK_WEBHOOK_SIGNING_SECRET is not set");
      return new Response("Webhook not configured", { status: 500 });
    }

    let event: WebhookEvent;
    try {
      event = await verifyWebhook(request, { signingSecret });
    } catch {
      console.error("Clerk webhook verification failed");
      return new Response("Invalid signature", { status: 400 });
    }
    const eventAt = event.timestamp;

    switch (event.type) {
      case "user.created":
      case "user.updated": {
        const { id, email_addresses, primary_email_address_id } = event.data;
        const email = email_addresses.find(
          (e) => e.id === primary_email_address_id,
        )?.email_address;
        if (!email) {
          console.error("Clerk user has no primary email", id);
          return new Response("No primary email", { status: 422 });
        }
        await ctx.runMutation(internal.users.upsertFromClerk, {
          clerkId: id,
          email,
          eventAt,
        });
        break;
      }
      case "user.deleted":
        if (event.data.id) {
          await ctx.runMutation(internal.users.deleteFromClerk, {
            clerkId: event.data.id,
            eventAt,
          });
        }
        break;
    }
    return new Response(null, { status: 200 });
  }),
});

export default http;
