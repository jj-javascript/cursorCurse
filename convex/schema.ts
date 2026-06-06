import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const orgRole = v.union(
  v.literal("owner"),
  v.literal("admin"),
  v.literal("member")
);

const teamRole = v.union(v.literal("lead"), v.literal("member"));

const projectScope = v.union(
  v.literal("personal"),
  v.literal("organization"),
  v.literal("team")
);

const inviteStatus = v.union(
  v.literal("pending"),
  v.literal("accepted"),
  v.literal("revoked"),
  v.literal("expired")
);

const accountType = v.union(
  v.literal("personal"),
  v.literal("professional")
);

const subscriptionStatus = v.union(
  v.literal("active"),
  v.literal("past_due"),
  v.literal("canceled"),
  v.literal("trialing")
);

const planType = v.union(v.literal("personal"), v.literal("org"));

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    avatarUrl: v.optional(v.string()),
    accountType: v.optional(accountType),
    jobTitle: v.optional(v.string()),
    company: v.optional(v.string()),
    pendingOrgJoin: v.optional(v.boolean()),
    onboardingCompleted: v.optional(v.boolean()),
    lastActiveOrgClerkId: v.optional(v.string()),
    stripeCustomerId: v.optional(v.string()),
  })
    .index("by_email", ["email"])
    .index("by_clerk_id", ["clerkId"])
    .index("by_stripe_customer_id", ["stripeCustomerId"]),

  organizations: defineTable({
    clerkOrgId: v.string(),
    name: v.string(),
    slug: v.string(),
    domain: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    createdBy: v.id("users"),
    createdAt: v.number(),
    stripeCustomerId: v.optional(v.string()),
  })
    .index("by_clerk_org_id", ["clerkOrgId"])
    .index("by_slug", ["slug"])
    .index("by_domain", ["domain"])
    .index("by_stripe_customer_id", ["stripeCustomerId"]),

  orgMembers: defineTable({
    organizationId: v.id("organizations"),
    userId: v.id("users"),
    clerkOrgId: v.string(),
    clerkMembershipId: v.optional(v.string()),
    role: orgRole,
    joinedAt: v.number(),
  })
    .index("by_org", ["organizationId"])
    .index("by_user", ["userId"])
    .index("by_org_user", ["organizationId", "userId"])
    .index("by_clerk_org", ["clerkOrgId"])
    .index("by_clerk_org_user", ["clerkOrgId", "userId"]),

  orgInvites: defineTable({
    organizationId: v.id("organizations"),
    clerkInvitationId: v.optional(v.string()),
    email: v.string(),
    role: v.union(v.literal("admin"), v.literal("member")),
    status: inviteStatus,
    invitedBy: v.id("users"),
    invitedAt: v.number(),
    expiresAt: v.optional(v.number()),
  })
    .index("by_org", ["organizationId"])
    .index("by_email", ["email"])
    .index("by_clerk_invitation_id", ["clerkInvitationId"])
    .index("by_org_status", ["organizationId", "status"]),

  teams: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    description: v.optional(v.string()),
    slug: v.optional(v.string()),
    createdBy: v.id("users"),
    createdAt: v.number(),
  })
    .index("by_org", ["organizationId"])
    .index("by_org_name", ["organizationId", "name"]),

  teamMembers: defineTable({
    teamId: v.id("teams"),
    userId: v.id("users"),
    role: teamRole,
    joinedAt: v.number(),
  })
    .index("by_team", ["teamId"])
    .index("by_user", ["userId"])
    .index("by_team_user", ["teamId", "userId"]),

  boards: defineTable({
    title: v.string(),
    ownerId: v.id("users"),
    elements: v.string(),
    thumbnailUrl: v.optional(v.string()),
    priority: v.optional(
      v.union(v.literal("low"), v.literal("medium"), v.literal("high"))
    ),
    shareToken: v.optional(v.string()),
    scope: v.optional(projectScope),
    organizationId: v.optional(v.id("organizations")),
    teamId: v.optional(v.id("teams")),
  })
    .index("by_owner", ["ownerId"])
    .index("by_owner_scope", ["ownerId", "scope"])
    .index("by_share_token", ["shareToken"])
    .index("by_org", ["organizationId"])
    .index("by_team", ["teamId"]),

  boardShares: defineTable({
    boardId: v.id("boards"),
    userId: v.id("users"),
    role: v.union(v.literal("viewer"), v.literal("editor")),
  })
    .index("by_board", ["boardId"])
    .index("by_user", ["userId"])
    .index("by_board_user", ["boardId", "userId"]),

  meetings: defineTable({
    title: v.string(),
    hostId: v.id("users"),
    boardId: v.optional(v.id("boards")),
    scheduledAt: v.number(),
    durationMinutes: v.number(),
    livekitRoom: v.optional(v.string()),
    platform: v.optional(
      v.union(
        v.literal("livekit"),
        v.literal("zoom"),
        v.literal("google_meet")
      )
    ),
    externalLink: v.optional(v.string()),
    status: v.union(
      v.literal("scheduled"),
      v.literal("active"),
      v.literal("ended")
    ),
    scope: v.optional(projectScope),
    organizationId: v.optional(v.id("organizations")),
    teamId: v.optional(v.id("teams")),
  })
    .index("by_host", ["hostId"])
    .index("by_status", ["status"])
    .index("by_org", ["organizationId"])
    .index("by_team", ["teamId"]),

  meetingParticipants: defineTable({
    meetingId: v.id("meetings"),
    userId: v.id("users"),
  }).index("by_meeting", ["meetingId"]),

  meetingInvites: defineTable({
    meetingId: v.id("meetings"),
    email: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("accepted"),
      v.literal("declined")
    ),
    invitedAt: v.number(),
    notifiedStart: v.boolean(),
  })
    .index("by_meeting", ["meetingId"])
    .index("by_email", ["email"]),

  plans: defineTable({
    stripeProductId: v.string(),
    stripePriceId: v.string(),
    name: v.string(),
    type: planType,
    seatLimit: v.optional(v.number()),
    monthlyPrice: v.number(),
    features: v.array(v.string()),
    active: v.boolean(),
  })
    .index("by_stripe_price_id", ["stripePriceId"])
    .index("by_type", ["type"]),

  subscriptions: defineTable({
    stripeSubscriptionId: v.string(),
    stripeCustomerId: v.string(),
    stripePriceId: v.string(),
    planId: v.id("plans"),
    userId: v.optional(v.id("users")),
    organizationId: v.optional(v.id("organizations")),
    status: subscriptionStatus,
    currentPeriodStart: v.number(),
    currentPeriodEnd: v.number(),
    cancelAtPeriodEnd: v.boolean(),
  })
    .index("by_stripe_subscription_id", ["stripeSubscriptionId"])
    .index("by_stripe_customer_id", ["stripeCustomerId"])
    .index("by_user", ["userId"])
    .index("by_org", ["organizationId"]),

  aiUsage: defineTable({
    userId: v.id("users"),
    organizationId: v.optional(v.id("organizations")),
    feature: v.string(),
    usedAt: v.number(),
    boardId: v.optional(v.id("boards")),
  })
    .index("by_user_month", ["userId", "usedAt"])
    .index("by_org_month", ["organizationId", "usedAt"]),

  boardPresence: defineTable({
    boardId: v.id("boards"),
    clerkId: v.string(),
    userName: v.string(),
    avatarUrl: v.optional(v.string()),
    color: v.string(),
    cursorX: v.optional(v.number()),
    cursorY: v.optional(v.number()),
    lastActive: v.number(),
  })
    .index("by_board", ["boardId"])
    .index("by_board_clerk", ["boardId", "clerkId"]),
});
