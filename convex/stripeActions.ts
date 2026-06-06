"use node";

import { ConvexError } from "convex/values";
import { v } from "convex/values";
import Stripe from "stripe";
import { action } from "./_generated/server";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

const internalAny = internal as any;
const apiAny = api as any;

function getStripe() {
  const secret = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secret) {
    throw new ConvexError("STRIPE_SECRET_KEY is not configured");
  }
  return new Stripe(secret);
}

function getAppUrl() {
  const appUrl = process.env.APP_URL?.trim();
  if (!appUrl) {
    throw new ConvexError("APP_URL is not configured");
  }
  return appUrl.replace(/\/$/, "");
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

export const createCheckoutSession = action({
  args: {
    priceId: v.string(),
    isOrgSubscription: v.boolean(),
    organizationId: v.optional(v.id("organizations")),
  },
  returns: v.object({ url: v.string() }),
  handler: async (ctx, args) => {
    const stripe = getStripe();
    const appUrl = getAppUrl();

    if (args.isOrgSubscription && !args.organizationId) {
      throw new ConvexError("organizationId is required for org subscriptions");
    }

    const plan = await ctx.runQuery(apiAny.plans.listActive);
    const selectedPlan = plan.find((p: { stripePriceId: string }) =>
      p.stripePriceId === args.priceId
    );
    if (!selectedPlan) {
      throw new ConvexError("Invalid plan selected");
    }

    if (args.isOrgSubscription && selectedPlan.type !== "org") {
      throw new ConvexError("Selected plan is not an organization plan");
    }
    if (!args.isOrgSubscription && selectedPlan.type !== "personal") {
      throw new ConvexError("Selected plan is not a personal plan");
    }

    let customerId: string | undefined;
    let checkoutUserId: Id<"users">;

    if (args.isOrgSubscription && args.organizationId) {
      const org = await ctx.runQuery(apiAny.billing.getOrgBillingContext, {
        organizationId: args.organizationId,
      });
      checkoutUserId = (await ctx.runQuery(apiAny.billing.getPersonalBillingContext))
        .userId;
      customerId = org.stripeCustomerId;
      if (!customerId) {
        const customer = await stripe.customers.create({
          name: org.name,
          metadata: {
            organizationId: args.organizationId,
            type: "organization",
          },
        });
        customerId = customer.id;
        await ctx.runMutation(internalAny.subscriptions.setStripeCustomerId, {
          organizationId: args.organizationId,
          stripeCustomerId: customerId,
        });
      }
    } else {
      const user = await ctx.runQuery(apiAny.billing.getPersonalBillingContext);
      checkoutUserId = user.userId;
      customerId = user.stripeCustomerId;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email,
          name: user.name,
          metadata: {
            userId: user.userId,
            type: "personal",
          },
        });
        customerId = customer.id;
        await ctx.runMutation(internalAny.subscriptions.setStripeCustomerId, {
          userId: user.userId,
          stripeCustomerId: customerId,
        });
      }
    }

    const successUrl = args.isOrgSubscription
      ? `${appUrl}/org/settings/billing?success=true`
      : `${appUrl}/settings/billing?success=true`;
    const cancelUrl = `${appUrl}/pricing?canceled=true`;

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ["card"],
      line_items: [{ price: args.priceId, quantity: 1 }],
      mode: "subscription",
      allow_promotion_codes: true,
      subscription_data: {
        trial_period_days: 14,
        metadata: {
          userId: checkoutUserId,
          organizationId: args.organizationId ?? "",
          isOrgSubscription: args.isOrgSubscription.toString(),
        },
      },
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        userId: checkoutUserId,
        organizationId: args.organizationId ?? "",
        isOrgSubscription: args.isOrgSubscription.toString(),
        priceId: args.priceId,
      },
    });

    if (!session.url) {
      throw new ConvexError("Failed to create checkout session");
    }

    return { url: session.url };
  },
});

export const createPortalSession = action({
  args: {
    organizationId: v.optional(v.id("organizations")),
  },
  returns: v.object({ url: v.string() }),
  handler: async (ctx, args) => {
    const stripe = getStripe();
    const appUrl = getAppUrl();

    let customerId: string | undefined;
    let returnUrl = `${appUrl}/settings/billing`;

    if (args.organizationId) {
      const org = await ctx.runQuery(apiAny.billing.getOrgBillingContext, {
        organizationId: args.organizationId,
      });
      if (!org.stripeCustomerId) {
        throw new ConvexError("No billing account found for this organization");
      }
      customerId = org.stripeCustomerId;
      returnUrl = `${appUrl}/org/settings/billing`;
    } else {
      const user = await ctx.runQuery(apiAny.billing.getPersonalBillingContext);
      if (!user.stripeCustomerId) {
        throw new ConvexError("No billing account found");
      }
      customerId = user.stripeCustomerId;
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId!,
      return_url: returnUrl,
    });

    return { url: session.url };
  },
});

export const syncSubscriptionFromStripe = action({
  args: {
    stripeSubscriptionId: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const stripe = getStripe();
    const subscription = await stripe.subscriptions.retrieve(
      args.stripeSubscriptionId
    );

    const priceId = subscription.items.data[0]?.price.id;
    if (!priceId) {
      throw new ConvexError("Subscription has no price");
    }

    const metadata = subscription.metadata;
    const userId = metadata.userId as Id<"users"> | undefined;
    const organizationId = metadata.organizationId
      ? (metadata.organizationId as Id<"organizations">)
      : undefined;

    const sub = subscription as unknown as Stripe.Subscription & {
      current_period_start: number;
      current_period_end: number;
    };

    await ctx.runMutation(internalAny.subscriptions.upsertFromStripe, {
      stripeSubscriptionId: subscription.id,
      stripeCustomerId:
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer.id,
      stripePriceId: priceId,
      userId: organizationId ? undefined : userId,
      organizationId: organizationId || undefined,
      status: mapStripeStatus(subscription.status),
      currentPeriodStart: sub.current_period_start * 1000,
      currentPeriodEnd: sub.current_period_end * 1000,
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
    });

    return null;
  },
});
