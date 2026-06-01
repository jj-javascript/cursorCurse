import { v } from "convex/values";

export const userReturn = v.object({
  _id: v.id("users"),
  _creationTime: v.number(),
  clerkId: v.string(),
  name: v.string(),
  email: v.string(),
  avatarUrl: v.optional(v.string()),
  accountType: v.optional(
    v.union(v.literal("personal"), v.literal("professional"))
  ),
  jobTitle: v.optional(v.string()),
  company: v.optional(v.string()),
  pendingOrgJoin: v.optional(v.boolean()),
  onboardingCompleted: v.optional(v.boolean()),
  lastActiveOrgClerkId: v.optional(v.string()),
});
