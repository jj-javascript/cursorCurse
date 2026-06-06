import { v } from "convex/values";
import {
  internalMutation,
  mutation,
  query,
} from "./_generated/server";
import { requireOrgMember, requireUser } from "./lib/auth";
import { organizationReturn } from "./lib/orgFields";

export const getBySlug = query({
  args: { slug: v.string() },
  returns: v.union(organizationReturn, v.null()),
  handler: async (ctx, args) => {
    await requireUser(ctx);
    return await ctx.db
      .query("organizations")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
  },
});

export const getByClerkOrgId = query({
  args: { clerkOrgId: v.string() },
  returns: v.union(organizationReturn, v.null()),
  handler: async (ctx, args) => {
    await requireUser(ctx);
    return await ctx.db
      .query("organizations")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", args.clerkOrgId))
      .first();
  },
});

export const get = query({
  args: { organizationId: v.id("organizations") },
  returns: v.union(organizationReturn, v.null()),
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId, "member");
    return await ctx.db.get(args.organizationId);
  },
});

export const findByDomain = query({
  args: { domain: v.string() },
  returns: v.union(organizationReturn, v.null()),
  handler: async (ctx, args) => {
    await requireUser(ctx);
    const normalized = args.domain.trim().toLowerCase();
    if (!normalized) return null;
    return await ctx.db
      .query("organizations")
      .withIndex("by_domain", (q) => q.eq("domain", normalized))
      .first();
  },
});

export const searchByName = query({
  args: { query: v.string() },
  returns: v.array(organizationReturn),
  handler: async (ctx, args) => {
    await requireUser(ctx);
    const normalized = args.query.trim().toLowerCase();
    if (!normalized) return [];

    const orgs = await ctx.db.query("organizations").collect();
    return orgs.filter((org) => org.name.toLowerCase().includes(normalized));
  },
});

export const listForCurrentUser = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("organizations"),
      _creationTime: v.number(),
      clerkOrgId: v.string(),
      name: v.string(),
      slug: v.string(),
      domain: v.optional(v.string()),
      imageUrl: v.optional(v.string()),
      createdBy: v.id("users"),
      createdAt: v.number(),
      role: v.union(
        v.literal("owner"),
        v.literal("admin"),
        v.literal("member")
      ),
    })
  ),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const memberships = await ctx.db
      .query("orgMembers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    const orgs = [];
    for (const m of memberships) {
      const org = await ctx.db.get(m.organizationId);
      if (org) {
        orgs.push({ ...org, role: m.role });
      }
    }
    return orgs;
  },
});

export const upsertFromWebhook = internalMutation({
  args: {
    clerkOrgId: v.string(),
    name: v.string(),
    slug: v.string(),
    imageUrl: v.optional(v.string()),
    creatorClerkId: v.optional(v.string()),
    domain: v.optional(v.string()),
  },
  returns: v.id("organizations"),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("organizations")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", args.clerkOrgId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        name: args.name,
        slug: args.slug,
        imageUrl: args.imageUrl,
        ...(args.domain !== undefined ? { domain: args.domain } : {}),
      });
      return existing._id;
    }

    let createdBy = undefined as
      | import("./_generated/dataModel").Id<"users">
      | undefined;
    if (args.creatorClerkId) {
      const creator = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.creatorClerkId!))
        .first();
      if (creator) createdBy = creator._id;
    }
    if (!createdBy) {
      const fallback = await ctx.db.query("users").first();
      if (!fallback) throw new Error("No users exist to assign org creator");
      createdBy = fallback._id;
    }

    return await ctx.db.insert("organizations", {
      clerkOrgId: args.clerkOrgId,
      name: args.name,
      slug: args.slug,
      domain: args.domain,
      imageUrl: args.imageUrl,
      createdBy,
      createdAt: Date.now(),
    });
  },
});

export const setDomain = internalMutation({
  args: {
    clerkOrgId: v.string(),
    domain: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const org = await ctx.db
      .query("organizations")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", args.clerkOrgId))
      .first();
    if (!org) return null;
    await ctx.db.patch(org._id, { domain: args.domain.trim().toLowerCase() });
    return null;
  },
});

export const removeFromWebhook = internalMutation({
  args: { clerkOrgId: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const org = await ctx.db
      .query("organizations")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", args.clerkOrgId))
      .first();
    if (!org) return null;

    const members = await ctx.db
      .query("orgMembers")
      .withIndex("by_org", (q) => q.eq("organizationId", org._id))
      .collect();
    for (const m of members) await ctx.db.delete(m._id);

    const invites = await ctx.db
      .query("orgInvites")
      .withIndex("by_org", (q) => q.eq("organizationId", org._id))
      .collect();
    for (const inv of invites) await ctx.db.delete(inv._id);

    const teams = await ctx.db
      .query("teams")
      .withIndex("by_org", (q) => q.eq("organizationId", org._id))
      .collect();
    for (const team of teams) {
      const teamMembers = await ctx.db
        .query("teamMembers")
        .withIndex("by_team", (q) => q.eq("teamId", team._id))
        .collect();
      for (const tm of teamMembers) await ctx.db.delete(tm._id);
      await ctx.db.delete(team._id);
    }

    await ctx.db.delete(org._id);
    return null;
  },
});

export const ensureConvexOrg = mutation({
  args: {
    clerkOrgId: v.string(),
    name: v.string(),
    slug: v.string(),
    imageUrl: v.optional(v.string()),
    domain: v.optional(v.string()),
  },
  returns: v.id("organizations"),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const existing = await ctx.db
      .query("organizations")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", args.clerkOrgId))
      .first();
    if (existing) {
      if (args.domain && !existing.domain) {
        await ctx.db.patch(existing._id, {
          domain: args.domain.trim().toLowerCase(),
        });
      }
      return existing._id;
    }

    const orgId = await ctx.db.insert("organizations", {
      clerkOrgId: args.clerkOrgId,
      name: args.name,
      slug: args.slug,
      domain: args.domain?.trim().toLowerCase(),
      imageUrl: args.imageUrl,
      createdBy: user._id,
      createdAt: Date.now(),
    });

    const membership = await ctx.db
      .query("orgMembers")
      .withIndex("by_org_user", (q) =>
        q.eq("organizationId", orgId).eq("userId", user._id)
      )
      .first();
    if (!membership) {
      await ctx.db.insert("orgMembers", {
        organizationId: orgId,
        userId: user._id,
        clerkOrgId: args.clerkOrgId,
        role: "owner",
        joinedAt: Date.now(),
      });
    }

    return orgId;
  },
});
