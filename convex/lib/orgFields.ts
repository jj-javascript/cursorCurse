import { v } from "convex/values";

export const organizationReturn = v.object({
  _id: v.id("organizations"),
  _creationTime: v.number(),
  clerkOrgId: v.string(),
  name: v.string(),
  slug: v.string(),
  domain: v.optional(v.string()),
  imageUrl: v.optional(v.string()),
  createdBy: v.id("users"),
  createdAt: v.number(),
});
