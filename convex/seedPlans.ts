import { mutation } from "./_generated/server";
import { v } from "convex/values";

const DEFAULT_PLANS = [
  {
    stripeProductId: process.env.STRIPE_PRO_PRODUCT_ID ?? "prod_pro_placeholder",
    stripePriceId: process.env.STRIPE_PRO_PRICE_ID ?? "price_pro_placeholder",
    name: "Pro",
    type: "personal" as const,
    monthlyPrice: 1200,
    features: [
      "Unlimited AI style transfer",
      "Color scheme transformation",
      "Speech-to-visual generation",
      "Personal board AI features",
    ],
  },
  {
    stripeProductId:
      process.env.STRIPE_TEAM_PRODUCT_ID ?? "prod_team_placeholder",
    stripePriceId: process.env.STRIPE_TEAM_PRICE_ID ?? "price_team_placeholder",
    name: "Team",
    type: "org" as const,
    seatLimit: 5,
    monthlyPrice: 4900,
    features: [
      "AI features for all org members",
      "Up to 5 seats",
      "Organization & team boards",
      "14-day free trial",
    ],
  },
  {
    stripeProductId:
      process.env.STRIPE_BUSINESS_PRODUCT_ID ?? "prod_business_placeholder",
    stripePriceId:
      process.env.STRIPE_BUSINESS_PRICE_ID ?? "price_business_placeholder",
    name: "Business",
    type: "org" as const,
    seatLimit: 25,
    monthlyPrice: 14900,
    features: [
      "AI features for all org members",
      "Up to 25 seats",
      "Priority support",
      "14-day free trial",
    ],
  },
];

export const seedPlans = mutation({
  args: {
    plans: v.optional(
      v.array(
        v.object({
          stripeProductId: v.string(),
          stripePriceId: v.string(),
          name: v.string(),
          type: v.union(v.literal("personal"), v.literal("org")),
          seatLimit: v.optional(v.number()),
          monthlyPrice: v.number(),
          features: v.array(v.string()),
        })
      )
    ),
  },
  returns: v.array(v.id("plans")),
  handler: async (ctx, args) => {
    const plansToSeed = args.plans ?? DEFAULT_PLANS;
    const ids = [];

    for (const plan of plansToSeed) {
      const existing = await ctx.db
        .query("plans")
        .withIndex("by_stripe_price_id", (q) =>
          q.eq("stripePriceId", plan.stripePriceId)
        )
        .first();

      if (existing) {
        await ctx.db.patch(existing._id, {
          stripeProductId: plan.stripeProductId,
          name: plan.name,
          type: plan.type,
          seatLimit: plan.seatLimit,
          monthlyPrice: plan.monthlyPrice,
          features: plan.features,
          active: true,
        });
        ids.push(existing._id);
      } else {
        const id = await ctx.db.insert("plans", {
          ...plan,
          active: true,
        });
        ids.push(id);
      }
    }

    return ids;
  },
});
