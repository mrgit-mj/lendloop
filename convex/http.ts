import { verifyWebhook, WebhookEvent } from "@clerk/backend/webhooks";
import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { env, httpAction } from "./_generated/server";
import { verify } from "./signature";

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

// Returns the body of a call signed by n8n, or null if the signature is wrong.
async function readSignedBody(request: Request) {
  const secret = env.N8N_CALLBACK_SECRET;
  if (!secret) {
    console.error("N8N_CALLBACK_SECRET is not set");
    return null;
  }
  const body = await request.text();
  const valid = await verify(
    secret,
    request.headers.get("X-LendLoop-Timestamp") ?? "",
    body,
    request.headers.get("X-LendLoop-Signature") ?? "",
  );
  if (!valid) console.error("n8n call with an invalid signature refused");
  return valid ? body : null;
}

// n8n asks for the overdue loans that need a reminder today.
http.route({
  path: "/n8n/overdue-loans",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    if ((await readSignedBody(request)) === null) {
      return new Response("Invalid signature", { status: 401 });
    }
    const loans = await ctx.runMutation(
      internal.notifications.startOverdueReminders,
      {},
    );
    return Response.json({ loans });
  }),
});

// n8n reports whether a reminder was sent.
http.route({
  path: "/n8n/reminder-status",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const body = await readSignedBody(request);
    if (body === null) {
      return new Response("Invalid signature", { status: 401 });
    }
    let data;
    try {
      data = JSON.parse(body);
    } catch {
      return new Response("Invalid JSON", { status: 400 });
    }
    const { notificationId, status } = data ?? {};
    if (
      typeof notificationId !== "string" ||
      (status !== "sent" && status !== "failed")
    ) {
      return new Response("Invalid fields", { status: 400 });
    }
    const found = await ctx.runMutation(internal.notifications.reportReminder, {
      notificationId,
      status,
    });
    if (!found) return new Response("Reminder not found", { status: 404 });
    return Response.json({ status });
  }),
});

export default http;
