import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";
import { requireOrgMember } from "./lib/auth";

export const listPendingByOrg = query({
  args: { organizationId: v.id("organizations") },
  returns: v.array(
    v.object({
      _id: v.id("orgInvites"),
      _creationTime: v.number(),
      organizationId: v.id("organizations"),
      clerkInvitationId: v.optional(v.string()),
      email: v.string(),
      role: v.union(v.literal("admin"), v.literal("member")),
      status: v.union(
        v.literal("pending"),
        v.literal("accepted"),
        v.literal("revoked"),
        v.literal("expired")
      ),
      invitedBy: v.id("users"),
      invitedAt: v.number(),
      expiresAt: v.optional(v.number()),
    })
  ),
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId, "admin");
    return await ctx.db
      .query("orgInvites")
      .withIndex("by_org_status", (q) =>
        q.eq("organizationId", args.organizationId).eq("status", "pending")
      )
      .collect();
  },
});

export const upsertFromWebhook = internalMutation({
  args: {
    clerkInvitationId: v.string(),
    clerkOrgId: v.string(),
    email: v.string(),
    role: v.union(v.literal("admin"), v.literal("member")),
    status: v.union(
      v.literal("pending"),
      v.literal("accepted"),
      v.literal("revoked"),
      v.literal("expired")
    ),
    invitedByClerkId: v.optional(v.string()),
    expiresAt: v.optional(v.number()),
  },
  returns: v.id("orgInvites"),
  handler: async (ctx, args) => {
    const org = await ctx.db
      .query("organizations")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", args.clerkOrgId))
      .first();
    if (!org) throw new Error("Organization not found for invite");

    let invitedBy = await ctx.db.query("users").first();
    if (args.invitedByClerkId) {
      const inviter = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) =>
          q.eq("clerkId", args.invitedByClerkId!)
        )
        .first();
      if (inviter) invitedBy = inviter;
    }
    if (!invitedBy) throw new Error("No inviter user found");

    const existing = await ctx.db
      .query("orgInvites")
      .withIndex("by_clerk_invitation_id", (q) =>
        q.eq("clerkInvitationId", args.clerkInvitationId)
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        status: args.status,
        email: args.email,
        role: args.role,
        expiresAt: args.expiresAt,
      });
      return existing._id;
    }

    return await ctx.db.insert("orgInvites", {
      organizationId: org._id,
      clerkInvitationId: args.clerkInvitationId,
      email: args.email,
      role: args.role,
      status: args.status,
      invitedBy: invitedBy._id,
      invitedAt: Date.now(),
      expiresAt: args.expiresAt,
    });
  },
});

export const mirrorPendingInvite = internalMutation({
  args: {
    organizationId: v.id("organizations"),
    clerkInvitationId: v.string(),
    email: v.string(),
    role: v.union(v.literal("admin"), v.literal("member")),
    invitedBy: v.id("users"),
    expiresAt: v.optional(v.number()),
  },
  returns: v.id("orgInvites"),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("orgInvites")
      .withIndex("by_clerk_invitation_id", (q) =>
        q.eq("clerkInvitationId", args.clerkInvitationId)
      )
      .first();
    if (existing) return existing._id;

    return await ctx.db.insert("orgInvites", {
      organizationId: args.organizationId,
      clerkInvitationId: args.clerkInvitationId,
      email: args.email,
      role: args.role,
      status: "pending",
      invitedBy: args.invitedBy,
      invitedAt: Date.now(),
      expiresAt: args.expiresAt,
    });
  },
});
