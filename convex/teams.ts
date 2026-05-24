import { ConvexError } from "convex/values";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireOrgMember, requireUser } from "./lib/auth";

const teamReturn = v.object({
  _id: v.id("teams"),
  _creationTime: v.number(),
  organizationId: v.id("organizations"),
  name: v.string(),
  description: v.optional(v.string()),
  slug: v.optional(v.string()),
  createdBy: v.id("users"),
  createdAt: v.number(),
  memberCount: v.number(),
});

export const listByOrg = query({
  args: { organizationId: v.id("organizations") },
  returns: v.array(teamReturn),
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId, "member");
    const teams = await ctx.db
      .query("teams")
      .withIndex("by_org", (q) => q.eq("organizationId", args.organizationId))
      .collect();
    const result = [];
    for (const team of teams) {
      const members = await ctx.db
        .query("teamMembers")
        .withIndex("by_team", (q) => q.eq("teamId", team._id))
        .collect();
      result.push({ ...team, memberCount: members.length });
    }
    return result;
  },
});

export const get = query({
  args: { teamId: v.id("teams") },
  returns: v.union(
    v.object({
      _id: v.id("teams"),
      _creationTime: v.number(),
      organizationId: v.id("organizations"),
      name: v.string(),
      description: v.optional(v.string()),
      slug: v.optional(v.string()),
      createdBy: v.id("users"),
      createdAt: v.number(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const team = await ctx.db.get(args.teamId);
    if (!team) return null;
    await requireOrgMember(ctx, team.organizationId, "member");
    return team;
  },
});

export const create = mutation({
  args: {
    organizationId: v.id("organizations"),
    name: v.string(),
    description: v.optional(v.string()),
  },
  returns: v.id("teams"),
  handler: async (ctx, args) => {
    const { user } = await requireOrgMember(ctx, args.organizationId, "admin");
    const name = args.name.trim();
    if (!name) throw new ConvexError("Team name is required");

    const duplicate = await ctx.db
      .query("teams")
      .withIndex("by_org_name", (q) =>
        q.eq("organizationId", args.organizationId).eq("name", name)
      )
      .first();
    if (duplicate) throw new ConvexError("A team with this name already exists");

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const teamId = await ctx.db.insert("teams", {
      organizationId: args.organizationId,
      name,
      description: args.description,
      slug,
      createdBy: user._id,
      createdAt: Date.now(),
    });

    await ctx.db.insert("teamMembers", {
      teamId,
      userId: user._id,
      role: "lead",
      joinedAt: Date.now(),
    });

    return teamId;
  },
});

export const update = mutation({
  args: {
    teamId: v.id("teams"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const team = await ctx.db.get(args.teamId);
    if (!team) throw new ConvexError("Team not found");
    await requireOrgMember(ctx, team.organizationId, "admin");

    const patch: { name?: string; description?: string; slug?: string } = {};
    if (args.name !== undefined) {
      const name = args.name.trim();
      if (!name) throw new ConvexError("Team name is required");
      const duplicate = await ctx.db
        .query("teams")
        .withIndex("by_org_name", (q) =>
          q.eq("organizationId", team.organizationId).eq("name", name)
        )
        .first();
      if (duplicate && duplicate._id !== team._id) {
        throw new ConvexError("A team with this name already exists");
      }
      patch.name = name;
      patch.slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    }
    if (args.description !== undefined) patch.description = args.description;
    await ctx.db.patch(args.teamId, patch);
    return null;
  },
});

export const remove = mutation({
  args: { teamId: v.id("teams") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const team = await ctx.db.get(args.teamId);
    if (!team) throw new ConvexError("Team not found");
    await requireOrgMember(ctx, team.organizationId, "admin");

    const members = await ctx.db
      .query("teamMembers")
      .withIndex("by_team", (q) => q.eq("teamId", args.teamId))
      .collect();
    for (const m of members) await ctx.db.delete(m._id);

    const boards = await ctx.db
      .query("boards")
      .withIndex("by_team", (q) => q.eq("teamId", args.teamId))
      .collect();
    for (const board of boards) {
      await ctx.db.patch(board._id, {
        scope: "organization",
        teamId: undefined,
      });
    }

    await ctx.db.delete(args.teamId);
    return null;
  },
});
