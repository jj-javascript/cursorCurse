import { internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { requireUser } from "./lib/auth";

export const track = internalMutation({
  args: {
    userId: v.id("users"),
    organizationId: v.optional(v.id("organizations")),
    feature: v.string(),
    boardId: v.optional(v.id("boards")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.insert("aiUsage", {
      userId: args.userId,
      organizationId: args.organizationId,
      feature: args.feature,
      usedAt: Date.now(),
      boardId: args.boardId,
    });
    return null;
  },
});

export const trackForCurrentUser = internalMutation({
  args: {
    feature: v.string(),
    boardId: v.optional(v.id("boards")),
    organizationId: v.optional(v.id("organizations")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await ctx.db.insert("aiUsage", {
      userId: user._id,
      organizationId: args.organizationId,
      feature: args.feature,
      usedAt: Date.now(),
      boardId: args.boardId,
    });
    return null;
  },
});
