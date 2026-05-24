"use node";

import { ConvexError } from "convex/values";
import { v } from "convex/values";
import { action } from "./_generated/server";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

const apiAny = api as any;
const internalAny = internal as any;

function clerkHeaders() {
  const secret = process.env.CLERK_SECRET_KEY;
  if (!secret) throw new ConvexError("CLERK_SECRET_KEY is not configured");
  return {
    Authorization: `Bearer ${secret}`,
    "Content-Type": "application/json",
  };
}

function mapConvexRoleToClerk(role: "admin" | "member") {
  return role === "admin" ? "org:admin" : "org:member";
}

export const createOrganizationInvite = action({
  args: {
    organizationId: v.id("organizations"),
    email: v.string(),
    role: v.union(v.literal("admin"), v.literal("member")),
    redirectUrl: v.optional(v.string()),
  },
  returns: v.object({
    clerkInvitationId: v.string(),
    inviteId: v.id("orgInvites"),
  }),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");

    const org = await ctx.runQuery(apiAny.organizations.get, {
      organizationId: args.organizationId,
    });
    if (!org) throw new ConvexError("Organization not found");

    const email = args.email.trim().toLowerCase();
    if (!email) throw new ConvexError("Email is required");

    const res = await fetch(
      `https://api.clerk.com/v1/organizations/${org.clerkOrgId}/invitations`,
      {
        method: "POST",
        headers: clerkHeaders(),
        body: JSON.stringify({
          email_address: email,
          role: mapConvexRoleToClerk(args.role),
          redirect_url: args.redirectUrl,
        }),
      }
    );

    if (!res.ok) {
      const err = await res.text();
      throw new ConvexError(`Failed to create invite: ${err}`);
    }

    const data = (await res.json()) as {
      id: string;
      expires_at?: number;
    };

    const currentUser = await ctx.runQuery(api.users.getCurrent);
    if (!currentUser) throw new ConvexError("User not found");

    const inviteId = await ctx.runMutation(
      internalAny.orgInvites.mirrorPendingInvite,
      {
        organizationId: args.organizationId,
        clerkInvitationId: data.id,
        email,
        role: args.role,
        invitedBy: currentUser._id,
        expiresAt: data.expires_at,
      }
    );

    return { clerkInvitationId: data.id, inviteId };
  },
});

export const revokeOrganizationInvite = action({
  args: {
    organizationId: v.id("organizations"),
    inviteId: v.id("orgInvites"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");

    const org = await ctx.runQuery(apiAny.organizations.get, {
      organizationId: args.organizationId,
    });
    if (!org) throw new ConvexError("Organization not found");

    const invites = (await ctx.runQuery(apiAny.orgInvites.listPendingByOrg, {
      organizationId: args.organizationId,
    })) as Array<{
      _id: Id<"orgInvites">;
      clerkInvitationId?: string;
      email: string;
      role: "admin" | "member";
    }>;
    const invite = invites.find((i) => i._id === args.inviteId);
    if (!invite?.clerkInvitationId) {
      throw new ConvexError("Invite not found");
    }

    const res = await fetch(
      `https://api.clerk.com/v1/organizations/${org.clerkOrgId}/invitations/${invite.clerkInvitationId}/revoke`,
      {
        method: "POST",
        headers: clerkHeaders(),
      }
    );

    if (!res.ok) {
      const err = await res.text();
      throw new ConvexError(`Failed to revoke invite: ${err}`);
    }

    await ctx.runMutation(internalAny.orgInvites.upsertFromWebhook, {
      clerkInvitationId: invite.clerkInvitationId,
      clerkOrgId: org.clerkOrgId,
      email: invite.email,
      role: invite.role,
      status: "revoked",
    });

    return null;
  },
});
