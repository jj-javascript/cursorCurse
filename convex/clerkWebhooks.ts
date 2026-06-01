import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";
import { v } from "convex/values";

const internalAny = internal as any;

function mapClerkOrgRole(role: string): "owner" | "admin" | "member" {
  if (role === "org:admin" || role === "admin") return "admin";
  if (role === "org:member" || role === "member") return "member";
  return "owner";
}

function mapInviteRole(role: string): "admin" | "member" {
  if (role === "org:admin" || role === "admin") return "admin";
  return "member";
}

export const handleClerkEvent = internalAction({
  args: { payload: v.any() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const event = args.payload as {
      type: string;
      data: Record<string, unknown>;
    };

    switch (event.type) {
      case "user.created":
      case "user.updated": {
        const data = event.data as {
          id: string;
          first_name?: string;
          last_name?: string;
          image_url?: string;
          email_addresses?: Array<{ email_address: string }>;
          public_metadata?: { accountType?: "personal" | "professional" };
        };
        const email =
          data.email_addresses?.[0]?.email_address ?? "";
        const name =
          [data.first_name, data.last_name].filter(Boolean).join(" ") ||
          email ||
          "User";
        await ctx.runMutation(internal.users.upsertFromWebhook, {
          clerkId: data.id,
          name,
          email,
          avatarUrl: data.image_url,
          accountType: data.public_metadata?.accountType,
        });
        break;
      }

      case "organization.created":
      case "organization.updated": {
        const data = event.data as {
          id: string;
          name: string;
          slug: string;
          image_url?: string;
          created_by?: string;
        };
        await ctx.runMutation(internalAny.organizations.upsertFromWebhook, {
          clerkOrgId: data.id,
          name: data.name,
          slug: data.slug,
          imageUrl: data.image_url,
          creatorClerkId: data.created_by,
        });
        break;
      }

      case "organization.deleted": {
        const data = event.data as { id: string };
        await ctx.runMutation(internalAny.organizations.removeFromWebhook, {
          clerkOrgId: data.id,
        });
        break;
      }

      case "organizationMembership.created":
      case "organizationMembership.updated": {
        const data = event.data as {
          id?: string;
          organization?: { id: string };
          organization_id?: string;
          public_user_data?: {
            user_id: string;
            first_name?: string;
            last_name?: string;
            image_url?: string;
            identifier?: string;
          };
          public_metadata?: { role?: string };
          role?: string;
        };
        const clerkOrgId =
          data.organization?.id ?? data.organization_id ?? "";
        const publicUser = data.public_user_data;
        if (!clerkOrgId || !publicUser?.user_id) break;

        const role = mapClerkOrgRole(
          data.role ?? data.public_metadata?.role ?? "member"
        );
        await ctx.runMutation(internalAny.orgMembers.upsertFromWebhook, {
          clerkOrgId,
          clerkUserId: publicUser.user_id,
          clerkMembershipId: data.id,
          role,
          email: publicUser.identifier,
          name: [publicUser.first_name, publicUser.last_name]
            .filter(Boolean)
            .join(" "),
          avatarUrl: publicUser.image_url,
        });
        break;
      }

      case "organizationMembership.deleted": {
        const data = event.data as {
          organization?: { id: string };
          organization_id?: string;
          public_user_data?: { user_id: string };
        };
        const clerkOrgId =
          data.organization?.id ?? data.organization_id ?? "";
        const clerkUserId = data.public_user_data?.user_id;
        if (!clerkOrgId || !clerkUserId) break;
        await ctx.runMutation(internalAny.orgMembers.removeFromWebhook, {
          clerkOrgId,
          clerkUserId,
        });
        break;
      }

      case "organizationInvitation.created": {
        const data = event.data as {
          id: string;
          organization_id: string;
          email_address: string;
          role: string;
          status?: string;
          expires_at?: number;
        };
        await ctx.runMutation(internalAny.orgInvites.upsertFromWebhook, {
          clerkInvitationId: data.id,
          clerkOrgId: data.organization_id,
          email: data.email_address,
          role: mapInviteRole(data.role),
          status: "pending",
          expiresAt: data.expires_at,
        });
        break;
      }

      case "organizationInvitation.accepted":
      case "organizationInvitation.revoked": {
        const data = event.data as {
          id: string;
          organization_id: string;
          email_address: string;
          role: string;
          status?: string;
        };
        await ctx.runMutation(internalAny.orgInvites.upsertFromWebhook, {
          clerkInvitationId: data.id,
          clerkOrgId: data.organization_id,
          email: data.email_address,
          role: mapInviteRole(data.role),
          status:
            event.type === "organizationInvitation.accepted"
              ? "accepted"
              : "revoked",
        });
        break;
      }

      default:
        break;
    }

    return null;
  },
});
