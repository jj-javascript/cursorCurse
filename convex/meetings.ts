import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { api } from "./_generated/api";
import { requireBoardAccess, requireUser } from "./lib/auth";

const meetingValidator = v.object({
  _id: v.id("meetings"),
  _creationTime: v.number(),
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
});

export const schedule = mutation({
  args: {
    title: v.string(),
    boardId: v.optional(v.id("boards")),
    scheduledAt: v.number(),
    durationMinutes: v.number(),
    platform: v.optional(
      v.union(
        v.literal("livekit"),
        v.literal("zoom"),
        v.literal("google_meet")
      )
    ),
    externalLink: v.optional(v.string()),
  },
  returns: v.id("meetings"),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (args.boardId) {
      await requireBoardAccess(ctx, args.boardId);
    }
    const platform = args.platform ?? "livekit";
    return await ctx.db.insert("meetings", {
      title: args.title,
      hostId: user._id,
      boardId: args.boardId,
      scheduledAt: args.scheduledAt,
      durationMinutes: args.durationMinutes,
      platform,
      externalLink: args.externalLink,
      status: "scheduled",
    });
  },
});

export const list = query({
  args: {},
  returns: v.array(meetingValidator),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    return await ctx.db
      .query("meetings")
      .withIndex("by_host", (q) => q.eq("hostId", user._id))
      .order("desc")
      .collect();
  },
});

export const get = query({
  args: { meetingId: v.id("meetings") },
  returns: v.union(meetingValidator, v.null()),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) return null;
    if (meeting.hostId === user._id) return meeting;
    const participant = await ctx.db
      .query("meetingParticipants")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .filter((q) => q.eq(q.field("userId"), user._id))
      .first();
    if (!participant) {
      throw new Error("Access denied");
    }
    return meeting;
  },
});

export const join = mutation({
  args: { meetingId: v.id("meetings") },
  returns: v.string(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) {
      throw new Error("Meeting not found");
    }
    const wasScheduled = meeting.status === "scheduled";
    const roomName = `ideata-meeting-${args.meetingId}`;
    await ctx.db.patch(args.meetingId, {
      status: "active",
      livekitRoom: roomName,
    });
    const existing = await ctx.db
      .query("meetingParticipants")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .filter((q) => q.eq(q.field("userId"), user._id))
      .first();
    if (!existing) {
      await ctx.db.insert("meetingParticipants", {
        meetingId: args.meetingId,
        userId: user._id,
      });
    }
    if (wasScheduled) {
      const invites = await ctx.db
        .query("meetingInvites")
        .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
        .filter((q) => q.eq(q.field("notifiedStart"), false))
        .collect();
      const baseUrl = process.env.APP_URL ?? "";
      const meetingUrl = baseUrl ? `${baseUrl.replace(/\/$/, "")}/meeting/${args.meetingId}` : "";
      for (const inv of invites) {
        if (meetingUrl) {
          await ctx.scheduler.runAfter(0, api.email.sendMeetingStartedEmail, {
            to: inv.email,
            meetingTitle: meeting.title,
            meetingUrl,
          });
        }
        await ctx.db.patch(inv._id, { notifiedStart: true });
      }
    }
    return roomName;
  },
});

export const end = mutation({
  args: { meetingId: v.id("meetings") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) {
      throw new Error("Meeting not found");
    }
    if (meeting.hostId !== user._id) {
      throw new Error("Only the host can end this meeting");
    }
    await ctx.db.patch(args.meetingId, { status: "ended" });
    return null;
  },
});

export const addParticipant = mutation({
  args: {
    meetingId: v.id("meetings"),
    userId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) {
      throw new Error("Meeting not found");
    }
    if (meeting.hostId !== user._id) {
      throw new Error("Only the host can add participants");
    }
    const existing = await ctx.db
      .query("meetingParticipants")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .first();
    if (!existing) {
      await ctx.db.insert("meetingParticipants", {
        meetingId: args.meetingId,
        userId: args.userId,
      });
    }
    return null;
  },
});

export const removeParticipant = mutation({
  args: {
    meetingId: v.id("meetings"),
    userId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) {
      throw new Error("Meeting not found");
    }
    if (meeting.hostId !== user._id) {
      throw new Error("Only the host can remove participants");
    }
    const participant = await ctx.db
      .query("meetingParticipants")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .first();
    if (participant) {
      await ctx.db.delete(participant._id);
    }
    return null;
  },
});

export const remove = mutation({
  args: { meetingId: v.id("meetings") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const meeting = await ctx.db.get(args.meetingId);
    if (!meeting) {
      throw new Error("Meeting not found");
    }
    if (meeting.hostId !== user._id) {
      throw new Error("Only the host can delete this meeting");
    }
    // Delete associated participants
    const participants = await ctx.db
      .query("meetingParticipants")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .collect();
    for (const p of participants) {
      await ctx.db.delete(p._id);
    }
    // Delete associated invites
    const invites = await ctx.db
      .query("meetingInvites")
      .withIndex("by_meeting", (q) => q.eq("meetingId", args.meetingId))
      .collect();
    for (const inv of invites) {
      await ctx.db.delete(inv._id);
    }
    // Delete the meeting
    await ctx.db.delete(args.meetingId);
    return null;
  },
});

export const removeAllByHost = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const meetings = await ctx.db
      .query("meetings")
      .withIndex("by_host", (q) => q.eq("hostId", user._id))
      .collect();
    for (const meeting of meetings) {
      // Delete participants
      const participants = await ctx.db
        .query("meetingParticipants")
        .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
        .collect();
      for (const p of participants) {
        await ctx.db.delete(p._id);
      }
      // Delete invites
      const invites = await ctx.db
        .query("meetingInvites")
        .withIndex("by_meeting", (q) => q.eq("meetingId", meeting._id))
        .collect();
      for (const inv of invites) {
        await ctx.db.delete(inv._id);
      }
      // Delete the meeting
      await ctx.db.delete(meeting._id);
    }
    return null;
  },
});
