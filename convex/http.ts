import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { Webhook } from "svix";

const internalAny = internal as any;

const http = httpRouter();

http.route({
  path: "/stripe-webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const payload = await request.text();
    const signature = request.headers.get("stripe-signature");
    if (!signature) {
      return new Response("Missing stripe-signature header", { status: 400 });
    }

    try {
      await ctx.runAction(internalAny.stripeWebhooks.handleStripeEvent, {
        payload,
        signature,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Webhook processing failed";
      return new Response(message, { status: 400 });
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }),
});

http.route({
  path: "/clerk-webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const secret = process.env.CLERK_WEBHOOK_SECRET;
    if (!secret) {
      return new Response("Webhook secret not configured", { status: 500 });
    }

    const payload = await request.text();
    const headers: Record<string, string> = {};
    request.headers.forEach((value, key) => {
      headers[key] = value;
    });

    try {
      const wh = new Webhook(secret);
      const event = wh.verify(payload, headers) as { type: string; data: unknown };
      await ctx.runAction(internalAny.clerkWebhooks.handleClerkEvent, {
        payload: event,
      });
    } catch {
      return new Response("Invalid signature", { status: 401 });
    }

    return new Response(null, { status: 200 });
  }),
});

export default http;
