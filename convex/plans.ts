import { query } from "./_generated/server";
import { v } from "convex/values";

const planReturn = v.object({
  _id: v.id("plans"),
  _creationTime: v.number(),
  stripeProductId: v.string(),
  stripePriceId: v.string(),
  name: v.string(),
  type: v.union(v.literal("personal"), v.literal("org")),
  seatLimit: v.optional(v.number()),
  monthlyPrice: v.number(),
  features: v.array(v.string()),
  active: v.boolean(),
});

export const listActive = query({
  args: {},
  returns: v.array(planReturn),
  handler: async (ctx) => {
    const plans = await ctx.db.query("plans").collect();
    return plans.filter((plan) => plan.active);
  },
});

export const listByType = query({
  args: {
    type: v.union(v.literal("personal"), v.literal("org")),
  },
  returns: v.array(planReturn),
  handler: async (ctx, args) => {
    const plans = await ctx.db
      .query("plans")
      .withIndex("by_type", (q) => q.eq("type", args.type))
      .collect();
    return plans.filter((plan) => plan.active);
  },
});
