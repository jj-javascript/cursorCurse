import { query } from "./_generated/server";
import { v } from "convex/values";
import { requireOrgMember, requireUser } from "./lib/auth";

export const getPersonalBillingContext = query({
  args: {},
  returns: v.object({
    userId: v.id("users"),
    email: v.string(),
    name: v.string(),
    stripeCustomerId: v.optional(v.string()),
  }),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    return {
      userId: user._id,
      email: user.email,
      name: user.name,
      stripeCustomerId: user.stripeCustomerId,
    };
  },
});

export const getOrgBillingContext = query({
  args: { organizationId: v.id("organizations") },
  returns: v.object({
    organizationId: v.id("organizations"),
    name: v.string(),
    stripeCustomerId: v.optional(v.string()),
  }),
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId, "admin");
    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      throw new Error("Organization not found");
    }
    return {
      organizationId: org._id,
      name: org.name,
      stripeCustomerId: org.stripeCustomerId,
    };
  },
});
