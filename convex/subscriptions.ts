import { ConvexError } from "convex/values";
import { internalMutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import {
  getOrgMembership,
  hasAiAccess,
  requireOrgMember,
  requireUser,
} from "./lib/auth";

const subscriptionStatus = v.union(
  v.literal("active"),
  v.literal("past_due"),
  v.literal("canceled"),
  v.literal("trialing")
);

const subscriptionReturn = v.object({
  _id: v.id("subscriptions"),
  _creationTime: v.number(),
  stripeSubscriptionId: v.string(),
  stripeCustomerId: v.string(),
  stripePriceId: v.string(),
  planId: v.id("plans"),
  userId: v.optional(v.id("users")),
  organizationId: v.optional(v.id("organizations")),
  status: subscriptionStatus,
  currentPeriodStart: v.number(),
  currentPeriodEnd: v.number(),
  cancelAtPeriodEnd: v.boolean(),
});

const subscriptionWithPlanReturn = v.object({
  subscription: subscriptionReturn,
  plan: v.object({
    _id: v.id("plans"),
    name: v.string(),
    type: v.union(v.literal("personal"), v.literal("org")),
    seatLimit: v.optional(v.number()),
    monthlyPrice: v.number(),
    features: v.array(v.string()),
    stripePriceId: v.string(),
  }),
});

const ENTITLED_STATUSES = new Set(["active", "trialing", "past_due"]);

function isEntitledStatus(status: string) {
  return ENTITLED_STATUSES.has(status);
}

export const getPersonalSubscription = query({
  args: {},
  returns: v.union(subscriptionWithPlanReturn, v.null()),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();

    if (!subscription || !isEntitledStatus(subscription.status)) {
      return null;
    }

    const plan = await ctx.db.get(subscription.planId);
    if (!plan) return null;

    return {
      subscription,
      plan: {
        _id: plan._id,
        name: plan.name,
        type: plan.type,
        seatLimit: plan.seatLimit,
        monthlyPrice: plan.monthlyPrice,
        features: plan.features,
        stripePriceId: plan.stripePriceId,
      },
    };
  },
});

export const getOrgSubscription = query({
  args: { organizationId: v.id("organizations") },
  returns: v.union(subscriptionWithPlanReturn, v.null()),
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId, "member");
    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_org", (q) => q.eq("organizationId", args.organizationId))
      .first();

    if (!subscription || !isEntitledStatus(subscription.status)) {
      return null;
    }

    const plan = await ctx.db.get(subscription.planId);
    if (!plan) return null;

    return {
      subscription,
      plan: {
        _id: plan._id,
        name: plan.name,
        type: plan.type,
        seatLimit: plan.seatLimit,
        monthlyPrice: plan.monthlyPrice,
        features: plan.features,
        stripePriceId: plan.stripePriceId,
      },
    };
  },
});

export const hasAiAccessQuery = query({
  args: {
    feature: v.union(
      v.literal("style_transfer"),
      v.literal("color_scheme"),
      v.literal("visual_gen")
    ),
    boardId: v.optional(v.id("boards")),
  },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    try {
      await requireUser(ctx);
      return await hasAiAccess(ctx, args.feature, args.boardId);
    } catch {
      return false;
    }
  },
});

export const getAiAccessStatus = query({
  args: {
    boardId: v.optional(v.id("boards")),
  },
  returns: v.object({
    hasAccess: v.boolean(),
    source: v.union(
      v.literal("none"),
      v.literal("personal"),
      v.literal("organization")
    ),
    planName: v.optional(v.string()),
  }),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const personalSub = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();

    if (personalSub && isEntitledStatus(personalSub.status)) {
      const plan = await ctx.db.get(personalSub.planId);
      return {
        hasAccess: true,
        source: "personal" as const,
        planName: plan?.name,
      };
    }

    if (args.boardId) {
      const board = await ctx.db.get(args.boardId);
      if (board?.organizationId) {
        const orgSub = await ctx.db
          .query("subscriptions")
          .withIndex("by_org", (q) =>
            q.eq("organizationId", board.organizationId!)
          )
          .first();

        if (orgSub && isEntitledStatus(orgSub.status)) {
          const membership = await getOrgMembership(
            ctx,
            board.organizationId,
            user._id
          );
          if (membership) {
            const plan = await ctx.db.get(orgSub.planId);
            return {
              hasAccess: true,
              source: "organization" as const,
              planName: plan?.name,
            };
          }
        }
      }
    }

    const memberships = await ctx.db
      .query("orgMembers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    for (const membership of memberships) {
      const orgSub = await ctx.db
        .query("subscriptions")
        .withIndex("by_org", (q) =>
          q.eq("organizationId", membership.organizationId)
        )
        .first();

      if (orgSub && isEntitledStatus(orgSub.status)) {
        const plan = await ctx.db.get(orgSub.planId);
        return {
          hasAccess: true,
          source: "organization" as const,
          planName: plan?.name,
        };
      }
    }

    return { hasAccess: false, source: "none" as const };
  },
});

export const upsertFromStripe = internalMutation({
  args: {
    stripeSubscriptionId: v.string(),
    stripeCustomerId: v.string(),
    stripePriceId: v.string(),
    userId: v.optional(v.id("users")),
    organizationId: v.optional(v.id("organizations")),
    status: subscriptionStatus,
    currentPeriodStart: v.number(),
    currentPeriodEnd: v.number(),
    cancelAtPeriodEnd: v.boolean(),
  },
  returns: v.id("subscriptions"),
  handler: async (ctx, args) => {
    const plan = await ctx.db
      .query("plans")
      .withIndex("by_stripe_price_id", (q) =>
        q.eq("stripePriceId", args.stripePriceId)
      )
      .first();

    if (!plan) {
      throw new ConvexError(`Unknown Stripe price: ${args.stripePriceId}`);
    }

    const existing = await ctx.db
      .query("subscriptions")
      .withIndex("by_stripe_subscription_id", (q) =>
        q.eq("stripeSubscriptionId", args.stripeSubscriptionId)
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        stripeCustomerId: args.stripeCustomerId,
        stripePriceId: args.stripePriceId,
        planId: plan._id,
        userId: args.userId,
        organizationId: args.organizationId,
        status: args.status,
        currentPeriodStart: args.currentPeriodStart,
        currentPeriodEnd: args.currentPeriodEnd,
        cancelAtPeriodEnd: args.cancelAtPeriodEnd,
      });
      return existing._id;
    }

    return await ctx.db.insert("subscriptions", {
      stripeSubscriptionId: args.stripeSubscriptionId,
      stripeCustomerId: args.stripeCustomerId,
      stripePriceId: args.stripePriceId,
      planId: plan._id,
      userId: args.userId,
      organizationId: args.organizationId,
      status: args.status,
      currentPeriodStart: args.currentPeriodStart,
      currentPeriodEnd: args.currentPeriodEnd,
      cancelAtPeriodEnd: args.cancelAtPeriodEnd,
    });
  },
});

export const updateStatusByStripeId = internalMutation({
  args: {
    stripeSubscriptionId: v.string(),
    status: subscriptionStatus,
    currentPeriodStart: v.optional(v.number()),
    currentPeriodEnd: v.optional(v.number()),
    cancelAtPeriodEnd: v.optional(v.boolean()),
    stripePriceId: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_stripe_subscription_id", (q) =>
        q.eq("stripeSubscriptionId", args.stripeSubscriptionId)
      )
      .first();

    if (!subscription) {
      return null;
    }

    const patch: {
      status: typeof args.status;
      currentPeriodStart?: number;
      currentPeriodEnd?: number;
      cancelAtPeriodEnd?: boolean;
      stripePriceId?: string;
      planId?: Id<"plans">;
    } = { status: args.status };

    if (args.currentPeriodStart !== undefined) {
      patch.currentPeriodStart = args.currentPeriodStart;
    }
    if (args.currentPeriodEnd !== undefined) {
      patch.currentPeriodEnd = args.currentPeriodEnd;
    }
    if (args.cancelAtPeriodEnd !== undefined) {
      patch.cancelAtPeriodEnd = args.cancelAtPeriodEnd;
    }
    if (args.stripePriceId) {
      const plan = await ctx.db
        .query("plans")
        .withIndex("by_stripe_price_id", (q) =>
          q.eq("stripePriceId", args.stripePriceId!)
        )
        .first();
      if (plan) {
        patch.stripePriceId = args.stripePriceId;
        patch.planId = plan._id;
      }
    }

    await ctx.db.patch(subscription._id, patch);
    return null;
  },
});

export const setStripeCustomerId = internalMutation({
  args: {
    userId: v.optional(v.id("users")),
    organizationId: v.optional(v.id("organizations")),
    stripeCustomerId: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    if (args.userId) {
      await ctx.db.patch(args.userId, {
        stripeCustomerId: args.stripeCustomerId,
      });
    }
    if (args.organizationId) {
      await ctx.db.patch(args.organizationId, {
        stripeCustomerId: args.stripeCustomerId,
      });
    }
    return null;
  },
});
