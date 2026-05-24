import { ConvexError } from "convex/values";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  getOrgMembership,
  requireOrgMember,
  requireTeamMember,
  requireUser,
} from "./lib/auth";

const teamMemberReturn = v.object({
  _id: v.id("teamMembers"),
  _creationTime: v.number(),
  teamId: v.id("teams"),
  userId: v.id("users"),
  role: v.union(v.literal("lead"), v.literal("member")),
  joinedAt: v.number(),
  userName: v.string(),
  userEmail: v.string(),
  userAvatarUrl: v.optional(v.string()),
});

export const listByTeam = query({
  args: { teamId: v.id("teams") },
  returns: v.array(teamMemberReturn),
  handler: async (ctx, args) => {
    await requireTeamMember(ctx, args.teamId);
    const members = await ctx.db
      .query("teamMembers")
      .withIndex("by_team", (q) => q.eq("teamId", args.teamId))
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

export const listOrgUsersNotOnTeam = query({
  args: { teamId: v.id("teams") },
  returns: v.array(
    v.object({
      userId: v.id("users"),
      name: v.string(),
      email: v.string(),
      avatarUrl: v.optional(v.string()),
      orgRole: v.union(
        v.literal("owner"),
        v.literal("admin"),
        v.literal("member")
      ),
    })
  ),
  handler: async (ctx, args) => {
    const team = await ctx.db.get(args.teamId);
    if (!team) throw new ConvexError("Team not found");
    await requireOrgMember(ctx, team.organizationId, "admin");

    const orgMembers = await ctx.db
      .query("orgMembers")
      .withIndex("by_org", (q) => q.eq("organizationId", team.organizationId))
      .collect();
    const teamMembers = await ctx.db
      .query("teamMembers")
      .withIndex("by_team", (q) => q.eq("teamId", args.teamId))
      .collect();
    const onTeam = new Set(teamMembers.map((m) => m.userId));

    const result = [];
    for (const om of orgMembers) {
      if (onTeam.has(om.userId)) continue;
      const user = await ctx.db.get(om.userId);
      if (!user) continue;
      result.push({
        userId: user._id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        orgRole: om.role,
      });
    }
    return result;
  },
});

export const add = mutation({
  args: {
    teamId: v.id("teams"),
    userId: v.id("users"),
    role: v.optional(v.union(v.literal("lead"), v.literal("member"))),
  },
  returns: v.id("teamMembers"),
  handler: async (ctx, args) => {
    const team = await ctx.db.get(args.teamId);
    if (!team) throw new ConvexError("Team not found");
    await requireOrgMember(ctx, team.organizationId, "admin");

    const orgMembership = await getOrgMembership(
      ctx,
      team.organizationId,
      args.userId
    );
    if (!orgMembership) {
      throw new ConvexError("User must be an organization member first");
    }

    const existing = await ctx.db
      .query("teamMembers")
      .withIndex("by_team_user", (q) =>
        q.eq("teamId", args.teamId).eq("userId", args.userId)
      )
      .first();
    if (existing) return existing._id;

    return await ctx.db.insert("teamMembers", {
      teamId: args.teamId,
      userId: args.userId,
      role: args.role ?? "member",
      joinedAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: {
    teamId: v.id("teams"),
    memberId: v.id("teamMembers"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const team = await ctx.db.get(args.teamId);
    if (!team) throw new ConvexError("Team not found");
    await requireOrgMember(ctx, team.organizationId, "admin");

    const member = await ctx.db.get(args.memberId);
    if (!member || member.teamId !== args.teamId) {
      throw new ConvexError("Team member not found");
    }
    await ctx.db.delete(args.memberId);
    return null;
  },
});

export const listTeamsForCurrentUser = query({
  args: { organizationId: v.id("organizations") },
  returns: v.array(
    v.object({
      _id: v.id("teams"),
      name: v.string(),
      description: v.optional(v.string()),
      role: v.union(v.literal("lead"), v.literal("member")),
    })
  ),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await requireOrgMember(ctx, args.organizationId, "member");

    const memberships = await ctx.db
      .query("teamMembers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    const result = [];
    for (const m of memberships) {
      const team = await ctx.db.get(m.teamId);
      if (!team || team.organizationId !== args.organizationId) continue;
      result.push({
        _id: team._id,
        name: team.name,
        description: team.description,
        role: m.role,
      });
    }
    return result;
  },
});
