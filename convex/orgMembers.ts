import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, query } from "./_generated/server";
import { requireOrgMember, requireUser } from "./lib/auth";

const memberReturn = v.object({
  _id: v.id("orgMembers"),
  _creationTime: v.number(),
  organizationId: v.id("organizations"),
  userId: v.id("users"),
  clerkOrgId: v.string(),
  clerkMembershipId: v.optional(v.string()),
  role: v.union(v.literal("owner"), v.literal("admin"), v.literal("member")),
  joinedAt: v.number(),
  userName: v.string(),
  userEmail: v.string(),
  userAvatarUrl: v.optional(v.string()),
});

export const listByOrg = query({
  args: { organizationId: v.id("organizations") },
  returns: v.array(memberReturn),
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId, "member");
    const members = await ctx.db
      .query("orgMembers")
      .withIndex("by_org", (q) => q.eq("organizationId", args.organizationId))
      .collect();
    const result = [];
    for (const m of members) {
      const user = await ctx.db.get(m.userId);
      if (!user) continue;
      result.push({
        ...m,
        userName: user.name,
        userEmail: user.email,
        userAvatarUrl: user.avatarUrl,
      });
    }
    return result;
  },
});

export const getMyMembership = query({
  args: { organizationId: v.id("organizations") },
  returns: v.union(
    v.object({
      _id: v.id("orgMembers"),
      role: v.union(
        v.literal("owner"),
        v.literal("admin"),
        v.literal("member")
      ),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const membership = await ctx.db
      .query("orgMembers")
      .withIndex("by_org_user", (q) =>
        q.eq("organizationId", args.organizationId).eq("userId", user._id)
      )
      .first();
    if (!membership) return null;
    return { _id: membership._id, role: membership.role };
  },
});

export const getCurrentUserMembership = query({
  args: {},
  returns: v.union(
    v.object({
      _id: v.id("orgMembers"),
      organizationId: v.id("organizations"),
      clerkOrgId: v.string(),
      role: v.union(
        v.literal("owner"),
        v.literal("admin"),
        v.literal("member")
      ),
      organizationName: v.string(),
    }),
    v.null()
  ),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const membership = await ctx.db
      .query("orgMembers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();
    if (!membership) return null;

    const org = await ctx.db.get(membership.organizationId);
    if (!org) return null;

    return {
      _id: membership._id,
      organizationId: membership.organizationId,
      clerkOrgId: membership.clerkOrgId,
      role: membership.role,
      organizationName: org.name,
    };
  },
});

export const upsertFromWebhook = internalMutation({
  args: {
    clerkOrgId: v.string(),
    clerkUserId: v.string(),
    clerkMembershipId: v.optional(v.string()),
    role: v.union(v.literal("owner"), v.literal("admin"), v.literal("member")),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
  },
  returns: v.id("orgMembers"),
  handler: async (ctx, args) => {
    let user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkUserId))
      .first();
    const webhookEmail = args.email;
    if (!user && webhookEmail) {
      user = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", webhookEmail))
        .first();
    }
    if (!user) {
      const userId = await ctx.db.insert("users", {
        clerkId: args.clerkUserId,
        name: args.name ?? "User",
        email: args.email ?? "",
        avatarUrl: args.avatarUrl,
        onboardingCompleted: false,
      });
      user = (await ctx.db.get(userId))!;
    }

    const org = await ctx.db
      .query("organizations")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", args.clerkOrgId))
      .first();
    if (!org) {
      throw new Error(`Organization not found for clerk org ${args.clerkOrgId}`);
    }

    const existing = await ctx.db
      .query("orgMembers")
      .withIndex("by_org_user", (q) =>
        q.eq("organizationId", org._id).eq("userId", user._id)
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        role: args.role,
        clerkMembershipId: args.clerkMembershipId,
        clerkOrgId: args.clerkOrgId,
      });
      if (user.accountType === "professional") {
        await ctx.db.patch(user._id, {
          pendingOrgJoin: false,
          onboardingCompleted: true,
          lastActiveOrgClerkId: args.clerkOrgId,
        });
      }
      return existing._id;
    }

    const memberId = await ctx.db.insert("orgMembers", {
      organizationId: org._id,
      userId: user._id,
      clerkOrgId: args.clerkOrgId,
      clerkMembershipId: args.clerkMembershipId,
      role: args.role,
      joinedAt: Date.now(),
    });

    if (user.accountType === "professional") {
      await ctx.db.patch(user._id, {
        pendingOrgJoin: false,
        onboardingCompleted: true,
        lastActiveOrgClerkId: args.clerkOrgId,
      });
    }

    return memberId;
  },
});

export const removeFromWebhook = internalMutation({
  args: {
    clerkOrgId: v.string(),
    clerkUserId: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkUserId))
      .first();
    if (!user) return null;

    const org = await ctx.db
      .query("organizations")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", args.clerkOrgId))
      .first();
    if (!org) return null;

    const membership = await ctx.db
      .query("orgMembers")
      .withIndex("by_org_user", (q) =>
        q.eq("organizationId", org._id).eq("userId", user._id)
      )
      .first();
    if (membership) await ctx.db.delete(membership._id);

    const teamMemberships = await ctx.db
      .query("teamMembers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    for (const tm of teamMemberships) {
      const team = await ctx.db.get(tm.teamId);
      if (team?.organizationId === org._id) {
        await ctx.db.delete(tm._id);
      }
    }

    await ctx.scheduler.runAfter(0, internal.users.markPendingAfterOrgRemoval, {
      userId: user._id,
    });

    return null;
  },
});

export const updateRoleInternal = internalMutation({
  args: {
    organizationId: v.id("organizations"),
    memberId: v.id("orgMembers"),
    role: v.union(v.literal("admin"), v.literal("member")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const member = await ctx.db.get(args.memberId);
    if (!member || member.organizationId !== args.organizationId) {
      throw new Error("Member not found");
    }
    if (member.role === "owner") {
      throw new Error("Cannot change owner role");
    }
    await ctx.db.patch(args.memberId, { role: args.role });
    return null;
  },
});

export const removeMemberInternal = internalMutation({
  args: {
    organizationId: v.id("organizations"),
    memberId: v.id("orgMembers"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const member = await ctx.db.get(args.memberId);
    if (!member || member.organizationId !== args.organizationId) {
      throw new Error("Member not found");
    }
    if (member.role === "owner") {
      throw new Error("Cannot remove organization owner");
    }

    const teamMemberships = await ctx.db
      .query("teamMembers")
      .withIndex("by_user", (q) => q.eq("userId", member.userId))
      .collect();
    for (const tm of teamMemberships) {
      const team = await ctx.db.get(tm.teamId);
      if (team?.organizationId === args.organizationId) {
        await ctx.db.delete(tm._id);
      }
    }

    await ctx.db.delete(args.memberId);

    await ctx.scheduler.runAfter(0, internal.users.markPendingAfterOrgRemoval, {
      userId: member.userId,
    });

    return null;
  },
});
