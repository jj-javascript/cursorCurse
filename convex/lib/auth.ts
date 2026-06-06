import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

type Ctx = QueryCtx | MutationCtx;

export type OrgRole = "owner" | "admin" | "member";
export type TeamRole = "lead" | "member";

const ROLE_RANK: Record<OrgRole, number> = {
  member: 1,
  admin: 2,
  owner: 3,
};

export async function getIdentity(ctx: Ctx) {
  return await ctx.auth.getUserIdentity();
}

export async function requireIdentity(ctx: Ctx) {
  const identity = await getIdentity(ctx);
  if (!identity) {
    throw new ConvexError("Not authenticated");
  }
  return identity;
}

export async function requireUser(ctx: Ctx) {
  const identity = await requireIdentity(ctx);
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .first();
  if (!user) {
    throw new ConvexError("User profile not found");
  }
  return user;
}

export async function getOrgMembership(
  ctx: Ctx,
  organizationId: Id<"organizations">,
  userId: Id<"users">
) {
  return await ctx.db
    .query("orgMembers")
    .withIndex("by_org_user", (q) =>
      q.eq("organizationId", organizationId).eq("userId", userId)
    )
    .first();
}

export async function requireOrgMember(
  ctx: Ctx,
  organizationId: Id<"organizations">,
  minRole: OrgRole = "member"
) {
  const user = await requireUser(ctx);
  const membership = await getOrgMembership(ctx, organizationId, user._id);
  if (!membership) {
    throw new ConvexError("Not a member of this organization");
  }
  if (ROLE_RANK[membership.role] < ROLE_RANK[minRole]) {
    throw new ConvexError("Insufficient organization permissions");
  }
  return { user, membership };
}

export async function requireTeamMember(ctx: Ctx, teamId: Id<"teams">) {
  const user = await requireUser(ctx);
  const team = await ctx.db.get(teamId);
  if (!team) {
    throw new ConvexError("Team not found");
  }
  const teamMembership = await ctx.db
    .query("teamMembers")
    .withIndex("by_team_user", (q) =>
      q.eq("teamId", teamId).eq("userId", user._id)
    )
    .first();
  if (teamMembership) {
    return { user, team, teamMembership };
  }
  try {
    const { membership } = await requireOrgMember(
      ctx,
      team.organizationId,
      "admin"
    );
    return { user, team, teamMembership: null, orgMembership: membership };
  } catch {
    throw new ConvexError("Not a member of this team");
  }
}

export function boardScope(board: Doc<"boards">) {
  return board.scope ?? "personal";
}

export async function canAccessBoard(ctx: Ctx, board: Doc<"boards">) {
  const identity = await getIdentity(ctx);
  if (!identity) return false;

  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .first();
  if (!user) return false;

  if (board.ownerId === user._id) return true;

  const share = await ctx.db
    .query("boardShares")
    .withIndex("by_board_user", (q) =>
      q.eq("boardId", board._id).eq("userId", user._id)
    )
    .first();
  if (share) return true;

  const scope = boardScope(board);
  if (scope === "organization" && board.organizationId) {
    const membership = await getOrgMembership(
      ctx,
      board.organizationId,
      user._id
    );
    if (membership) return true;
  }

  if (scope === "team" && board.teamId) {
    const teamMembership = await ctx.db
      .query("teamMembers")
      .withIndex("by_team_user", (q) =>
        q.eq("teamId", board.teamId!).eq("userId", user._id)
      )
      .first();
    if (teamMembership) return true;
    if (board.organizationId) {
      const orgMembership = await getOrgMembership(
        ctx,
        board.organizationId,
        user._id
      );
      if (
        orgMembership &&
        (orgMembership.role === "admin" || orgMembership.role === "owner")
      ) {
        return true;
      }
    }
  }

  return false;
}

export async function requireBoardAccess(ctx: Ctx, boardId: Id<"boards">) {
  const board = await ctx.db.get(boardId);
  if (!board) {
    throw new ConvexError("Board not found");
  }
  const allowed = await canAccessBoard(ctx, board);
  if (!allowed) {
    throw new ConvexError("Access denied");
  }
  const user = await requireUser(ctx);
  return { board, user };
}

export type AiFeature = "style_transfer" | "color_scheme" | "visual_gen";

const ENTITLED_SUBSCRIPTION_STATUSES = new Set([
  "active",
  "trialing",
  "past_due",
]);

function hasEntitledSubscription(
  subscription: { status: string } | null | undefined
) {
  return (
    !!subscription && ENTITLED_SUBSCRIPTION_STATUSES.has(subscription.status)
  );
}

export async function hasAiAccess(
  ctx: Ctx,
  _feature: AiFeature,
  boardId?: Id<"boards">
): Promise<boolean> {
  const user = await requireUser(ctx);

  const personalSub = await ctx.db
    .query("subscriptions")
    .withIndex("by_user", (q) => q.eq("userId", user._id))
    .first();

  if (hasEntitledSubscription(personalSub)) {
    return true;
  }

  if (boardId) {
    const board = await ctx.db.get(boardId);
    if (board?.organizationId) {
      const orgSub = await ctx.db
        .query("subscriptions")
        .withIndex("by_org", (q) =>
          q.eq("organizationId", board.organizationId!)
        )
        .first();

      if (hasEntitledSubscription(orgSub)) {
        const membership = await getOrgMembership(
          ctx,
          board.organizationId,
          user._id
        );
        if (membership) return true;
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
    if (hasEntitledSubscription(orgSub)) {
      return true;
    }
  }

  return false;
}

export async function requireAiAccess(
  ctx: Ctx,
  feature: AiFeature,
  boardId?: Id<"boards">
) {
  const hasAccess = await hasAiAccess(ctx, feature, boardId);
  if (!hasAccess) {
    throw new ConvexError({ code: "SUBSCRIPTION_REQUIRED", feature });
  }
}
