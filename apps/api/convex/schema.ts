import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const schema = defineSchema({
  leads: defineTable({
    name: v.optional(v.string()),
    instaUsername: v.optional(v.string()),
    messages: v.optional(v.array(v.string())),
    parentLeadId: v.optional(v.id("leads")),
    source: v.union(
      v.literal("SUGGESTED"),
      v.literal("FOLLOWED"),
      v.literal("NEITHER"),
    ),
    status: v.union(
      v.literal("FINISHED"),
      v.literal("PROCESSING"),
      v.literal("IDLE"),
    ),

    // instagram info
    bio: v.optional(v.string()),
    followers: v.optional(v.number()),
    bioLinks: v.optional(v.array(v.string())),
    isInstaVerified: v.optional(v.boolean()),
    lastPostDate: v.optional(v.number()),
    instaName: v.optional(v.string()),
    isStoryActive: v.optional(v.boolean()),

    isSqueezed: v.optional(v.boolean()),
    isFilled: v.optional(v.boolean()),
    isScheduled: v.optional(v.boolean()),

    isInitatied: v.optional(v.boolean()),
    isLoomSent: v.optional(v.boolean()),
    isClosed: v.optional(v.boolean()),

    validationStatus: v.union(
      v.literal("PENDING"),
      v.literal("REFUSED"),
      v.literal("VALIDATED"),
    ),

    initiationDate: v.optional(v.number()),
    followUps: v.array(
      v.object({ date: v.number(), message: v.id("messages") }),
    ),
  }),

  messages: defineTable({
    text: v.string(),
    type: v.union(
      v.literal("OPENER"),
      v.literal("REPLY"),
      v.literal("FOLLOW_UP"),
    ),
    isLoom: v.optional(v.boolean()),
    isFollowUp: v.optional(v.boolean()),
  }),
});

export default schema;
