"use node";

import Stripe from "stripe";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";

const internalAny = internal as any;

function getStripe() {
  const secret = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secret) {
    throw new Error("STRIPE_SECRET_KEY is not configured");
  }
  return new Stripe(secret);
}

function mapStripeStatus(
  status: Stripe.Subscription.Status
): "active" | "past_due" | "canceled" | "trialing" {
  switch (status) {
    case "active":
      return "active";
    case "trialing":
      return "trialing";
    case "past_due":
    case "unpaid":
      return "past_due";
    default:
      return "canceled";
  }
}

function getSubscriptionPeriod(subscription: Stripe.Subscription) {
  const sub = subscription as Stripe.Subscription & {
    current_period_start: number;
    current_period_end: number;
  };
  return {
    currentPeriodStart: sub.current_period_start * 1000,
    currentPeriodEnd: sub.current_period_end * 1000,
  };
}

async function syncSubscription(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ctx: any,
  subscription: Stripe.Subscription,
  metadata?: Record<string, string>
) {
  const priceId = subscription.items.data[0]?.price.id;
  if (!priceId) return;

  const meta = { ...subscription.metadata, ...metadata };
  const userId = meta.userId ? (meta.userId as Id<"users">) : undefined;
  const organizationId = meta.organizationId
    ? (meta.organizationId as Id<"organizations">)
    : undefined;
  const isOrg = meta.isOrgSubscription === "true";

  await ctx.runMutation(internalAny.subscriptions.upsertFromStripe, {
    stripeSubscriptionId: subscription.id,
    stripeCustomerId:
      typeof subscription.customer === "string"
        ? subscription.customer
        : subscription.customer.id,
    stripePriceId: priceId,
    userId: isOrg ? undefined : userId,
    organizationId: isOrg ? organizationId : undefined,
    status: mapStripeStatus(subscription.status),
    currentPeriodStart: getSubscriptionPeriod(subscription).currentPeriodStart,
    currentPeriodEnd: getSubscriptionPeriod(subscription).currentPeriodEnd,
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
  });
}

export const handleStripeEvent = internalAction({
  args: {
    payload: v.string(),
    signature: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const stripe = getStripe();
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
    if (!webhookSecret) {
      throw new Error("STRIPE_WEBHOOK_SECRET is not configured");
    }

    const event = stripe.webhooks.constructEvent(
      args.payload,
      args.signature,
      webhookSecret
    );

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode !== "subscription" || !session.subscription) {
          break;
        }

        const subscriptionId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription.id;
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);

        await syncSubscription(ctx, subscription, {
          userId: session.metadata?.userId ?? "",
          organizationId: session.metadata?.organizationId ?? "",
          isOrgSubscription: session.metadata?.isOrgSubscription ?? "false",
        });

        if (session.customer) {
          const customerId =
            typeof session.customer === "string"
              ? session.customer
              : session.customer.id;

          if (session.metadata?.isOrgSubscription === "true") {
            const organizationId = session.metadata?.organizationId as
              | Id<"organizations">
              | undefined;
            if (organizationId) {
              await ctx.runMutation(
                internalAny.subscriptions.setStripeCustomerId,
                {
                  organizationId,
                  stripeCustomerId: customerId,
                }
              );
            }
          } else if (session.metadata?.userId) {
            await ctx.runMutation(internalAny.subscriptions.setStripeCustomerId, {
              userId: session.metadata.userId as Id<"users">,
              stripeCustomerId: customerId,
            });
          }
        }
        break;
      }

      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const period = getSubscriptionPeriod(subscription);
        await ctx.runMutation(
          internalAny.subscriptions.updateStatusByStripeId,
          {
            stripeSubscriptionId: subscription.id,
            status: mapStripeStatus(subscription.status),
            currentPeriodStart: period.currentPeriodStart,
            currentPeriodEnd: period.currentPeriodEnd,
            cancelAtPeriodEnd: subscription.cancel_at_period_end,
            stripePriceId: subscription.items.data[0]?.price.id,
          }
        );
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice & {
          subscription?: string | Stripe.Subscription | null;
        };
        if (!invoice.subscription) break;
        const subscriptionId =
          typeof invoice.subscription === "string"
            ? invoice.subscription
            : invoice.subscription.id;
        await ctx.runMutation(
          internalAny.subscriptions.updateStatusByStripeId,
          {
            stripeSubscriptionId: subscriptionId,
            status: "past_due",
          }
        );
        break;
      }

      default:
        break;
    }

    return null;
  },
});
