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

function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function extractEmailDomain(email: string) {
  const parts = email.trim().toLowerCase().split("@");
  return parts.length === 2 ? parts[1] : undefined;
}

type CreateOrganizationInviteResult = {
  clerkInvitationId: string;
  inviteId: Id<"orgInvites">;
};

export const setUserAccountType = action({
  args: {
    accountType: v.union(v.literal("personal"), v.literal("professional")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");

    const res = await fetch(`https://api.clerk.com/v1/users/${identity.subject}`, {
      method: "PATCH",
      headers: clerkHeaders(),
      body: JSON.stringify({
        public_metadata: { accountType: args.accountType },
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new ConvexError(`Failed to set account type: ${err}`);
    }

    await ctx.runMutation(api.users.setAccountType, {
      accountType: args.accountType,
    });

    return null;
  },
});

export const createOrganization = action({
  args: {
    name: v.string(),
    slug: v.optional(v.string()),
    domain: v.optional(v.string()),
  },
  returns: v.object({
    clerkOrgId: v.string(),
    organizationId: v.id("organizations"),
  }),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");

    const currentUser = (await ctx.runQuery(api.users.getCurrent)) as
      | { _id: Id<"users">; email: string }
      | null;
    if (!currentUser) throw new ConvexError("User not found");

    const existingMembership = await ctx.runQuery(
      apiAny.orgMembers.getCurrentUserMembership
    );
    if (existingMembership) {
      throw new ConvexError("You already belong to an organization");
    }

    const trimmedName = args.name.trim();
    if (!trimmedName) throw new ConvexError("Organization name is required");

    const slug = args.slug?.trim() || slugify(trimmedName);
    const domain =
      args.domain?.trim().toLowerCase() ||
      extractEmailDomain(currentUser.email);

    if (domain) {
      const existingByDomain = await ctx.runQuery(apiAny.organizations.findByDomain, {
        domain,
      });
      if (existingByDomain) {
        throw new ConvexError(
          "An organization with this email domain already exists"
        );
      }
    }

    const res = await fetch("https://api.clerk.com/v1/organizations", {
      method: "POST",
      headers: clerkHeaders(),
      body: JSON.stringify({
        name: trimmedName,
        slug,
        created_by: identity.subject,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new ConvexError(`Failed to create organization: ${err}`);
    }

    const data = (await res.json()) as {
      id: string;
      name: string;
      slug: string;
      image_url?: string;
    };

    const organizationId = (await ctx.runMutation(
      apiAny.organizations.ensureConvexOrg,
      {
        clerkOrgId: data.id,
        name: data.name ?? trimmedName,
        slug: data.slug ?? slug,
        imageUrl: data.image_url,
        domain,
      }
    )) as Id<"organizations">;

    await ctx.runMutation(api.users.completeProfessionalOnboarding, {
      clerkOrgId: data.id,
    });

    return { clerkOrgId: data.id, organizationId };
  },
});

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
  handler: async (ctx, args): Promise<CreateOrganizationInviteResult> => {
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

    const currentUser = (await ctx.runQuery(api.users.getCurrent)) as
      | { _id: Id<"users"> }
      | null;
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
    ) as Id<"orgInvites">;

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

export const updateOrganizationMemberRole = action({
  args: {
    organizationId: v.id("organizations"),
    memberId: v.id("orgMembers"),
    role: v.union(v.literal("admin"), v.literal("member")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");

    const org = await ctx.runQuery(apiAny.organizations.get, {
      organizationId: args.organizationId,
    });
    if (!org) throw new ConvexError("Organization not found");

    const members = (await ctx.runQuery(apiAny.orgMembers.listByOrg, {
      organizationId: args.organizationId,
    })) as Array<{
      _id: Id<"orgMembers">;
      userId: Id<"users">;
      role: "owner" | "admin" | "member";
    }>;
    const member = members.find((m) => m._id === args.memberId);
    if (!member) throw new ConvexError("Member not found");
    if (member.role === "owner") {
      throw new ConvexError("Cannot change owner role");
    }

    const targetUser = (await ctx.runQuery(api.users.get, {
      userId: member.userId,
    })) as { clerkId: string } | null;
    if (!targetUser) throw new ConvexError("User not found");

    const res = await fetch(
      `https://api.clerk.com/v1/organizations/${org.clerkOrgId}/memberships/${targetUser.clerkId}`,
      {
        method: "PATCH",
        headers: clerkHeaders(),
        body: JSON.stringify({ role: mapConvexRoleToClerk(args.role) }),
      }
    );

    if (!res.ok) {
      const err = await res.text();
      throw new ConvexError(`Failed to update member role: ${err}`);
    }

    await ctx.runMutation(internalAny.orgMembers.updateRoleInternal, args);
    return null;
  },
});

export const removeOrganizationMember = action({
  args: {
    organizationId: v.id("organizations"),
    memberId: v.id("orgMembers"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");

    const org = await ctx.runQuery(apiAny.organizations.get, {
      organizationId: args.organizationId,
    });
    if (!org) throw new ConvexError("Organization not found");

    const members = (await ctx.runQuery(apiAny.orgMembers.listByOrg, {
      organizationId: args.organizationId,
    })) as Array<{
      _id: Id<"orgMembers">;
      userId: Id<"users">;
      role: "owner" | "admin" | "member";
    }>;
    const member = members.find((m) => m._id === args.memberId);
    if (!member) throw new ConvexError("Member not found");
    if (member.role === "owner") {
      throw new ConvexError("Cannot remove organization owner");
    }

    const targetUser = (await ctx.runQuery(api.users.get, {
      userId: member.userId,
    })) as { clerkId: string } | null;
    if (!targetUser) throw new ConvexError("User not found");

    const res = await fetch(
      `https://api.clerk.com/v1/organizations/${org.clerkOrgId}/memberships/${targetUser.clerkId}`,
      {
        method: "DELETE",
        headers: clerkHeaders(),
      }
    );

    if (!res.ok) {
      const err = await res.text();
      throw new ConvexError(`Failed to remove member: ${err}`);
    }

    await ctx.runMutation(internalAny.orgMembers.removeMemberInternal, args);
    return null;
  },
});
