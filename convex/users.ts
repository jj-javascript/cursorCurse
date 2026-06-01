import { internalMutation, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireUser } from "./lib/auth";
import { userReturn } from "./lib/userFields";

export const create = mutation({
  args: {
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    avatarUrl: v.optional(v.string()),
  },
  returns: v.id("users"),
  handler: async (ctx, args) => {
    return await ctx.db.insert("users", {
      clerkId: args.clerkId,
      name: args.name,
      email: args.email,
      avatarUrl: args.avatarUrl,
      onboardingCompleted: false,
    });
  },
});

export const get = query({
  args: { userId: v.id("users") },
  returns: v.union(userReturn, v.null()),
  handler: async (ctx, args) => {
    return await ctx.db.get(args.userId);
  },
});

export const getCurrent = query({
  args: {},
  returns: v.union(userReturn, v.null()),
  handler: async (ctx) => {
    try {
      return await requireUser(ctx);
    } catch {
      return null;
    }
  },
});

export const getOrCreateByClerkId = mutation({
  args: {
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    avatarUrl: v.optional(v.string()),
  },
  returns: v.id("users"),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();
    if (existing) {
      await ctx.db.patch(existing._id, {
        name: args.name,
        email: args.email,
        avatarUrl: args.avatarUrl,
      });
      return existing._id;
    }
    return await ctx.db.insert("users", {
      clerkId: args.clerkId,
      name: args.name,
      email: args.email,
      avatarUrl: args.avatarUrl,
      onboardingCompleted: false,
    });
  },
});

export const getOrCreateByEmail = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    avatarUrl: v.optional(v.string()),
  },
  returns: v.id("users"),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();
    if (existing) {
      return existing._id;
    }
    return await ctx.db.insert("users", {
      clerkId: `legacy-${args.email}`,
      name: args.name,
      email: args.email,
      avatarUrl: args.avatarUrl,
      onboardingCompleted: false,
    });
  },
});

export const upsertFromWebhook = internalMutation({
  args: {
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    avatarUrl: v.optional(v.string()),
    accountType: v.optional(
      v.union(v.literal("personal"), v.literal("professional"))
    ),
  },
  returns: v.id("users"),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();
    if (existing) {
      await ctx.db.patch(existing._id, {
        name: args.name,
        email: args.email,
        avatarUrl: args.avatarUrl,
        ...(args.accountType !== undefined ? { accountType: args.accountType } : {}),
      });
      return existing._id;
    }
    return await ctx.db.insert("users", {
      clerkId: args.clerkId,
      name: args.name,
      email: args.email,
      avatarUrl: args.avatarUrl,
      accountType: args.accountType,
      onboardingCompleted: false,
    });
  },
});

export const setAccountType = mutation({
  args: {
    accountType: v.union(v.literal("personal"), v.literal("professional")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await ctx.db.patch(user._id, { accountType: args.accountType });
    return null;
  },
});

export const saveProfessionalProfile = mutation({
  args: {
    jobTitle: v.string(),
    company: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await ctx.db.patch(user._id, {
      accountType: "professional",
      jobTitle: args.jobTitle.trim(),
      company: args.company.trim(),
    });
    return null;
  },
});

export const setPendingOrgJoin = mutation({
  args: { pending: v.boolean() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await ctx.db.patch(user._id, { pendingOrgJoin: args.pending });
    return null;
  },
});

export const resetProfessionalOnboarding = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    await ctx.db.patch(user._id, {
      pendingOrgJoin: false,
      onboardingCompleted: false,
      jobTitle: undefined,
      company: undefined,
    });
    return null;
  },
});

export const completeOnboarding = mutation({
  args: {
    mode: v.union(v.literal("individual"), v.literal("organization")),
    clerkOrgId: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await ctx.db.patch(user._id, {
      onboardingCompleted: true,
      pendingOrgJoin: false,
      lastActiveOrgClerkId:
        args.mode === "organization" ? args.clerkOrgId : undefined,
    });
    return null;
  },
});

export const completePersonalOnboarding = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    await ctx.db.patch(user._id, {
      accountType: "personal",
      onboardingCompleted: true,
      pendingOrgJoin: false,
      lastActiveOrgClerkId: undefined,
    });
    return null;
  },
});

export const completeProfessionalOnboarding = mutation({
  args: { clerkOrgId: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await ctx.db.patch(user._id, {
      accountType: "professional",
      onboardingCompleted: true,
      pendingOrgJoin: false,
      lastActiveOrgClerkId: args.clerkOrgId,
    });
    return null;
  },
});

export const setActiveOrg = mutation({
  args: { clerkOrgId: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await ctx.db.patch(user._id, {
      lastActiveOrgClerkId: args.clerkOrgId,
    });
    return null;
  },
});

export const markPendingAfterOrgRemoval = internalMutation({
  args: { userId: v.id("users") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user || user.accountType !== "professional") return null;

    const memberships = await ctx.db
      .query("orgMembers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
    if (memberships.length > 0) return null;

    await ctx.db.patch(args.userId, {
      pendingOrgJoin: true,
      onboardingCompleted: false,
      lastActiveOrgClerkId: undefined,
    });
    return null;
  },
});
