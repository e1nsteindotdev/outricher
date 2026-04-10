import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import schema from "./schema";
import { partial } from "convex-helpers/validators";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const leads = await ctx.db
      .query("leads")
      .filter((q) => q.eq(q.field("validationStatus"), "VALIDATED"))
      .collect();
    return leads;
  },
});

export const getById = query({
  args: {
    leadId: v.id("leads"),
  },
  handler: async (ctx, { leadId }) => {
    return await ctx.db.get(leadId);
  },
});

export const listByParentLeadId = query({
  args: {
    parentLeadId: v.id("leads"),
  },
  handler: async (ctx, { parentLeadId }) => {
    return await ctx.db
      .query("leads")
      .filter((q) => q.eq(q.field("parentLeadId"), parentLeadId))
      .collect();
  },
});

export const getLeadToProcess = mutation({
  args: {},
  handler: async (ctx) => {
    const leads = await ctx.db
      .query("leads")
      .filter((q) => q.eq(q.field("status"), "IDLE"))
      .collect();
    for (let lead of leads) {
      const parentLead = lead?.parentLeadId
        ? await ctx.db.get(lead.parentLeadId)
        : null;
      if (!(parentLead && parentLead?.isScheduled)) {
        await ctx.db.patch(lead._id, { status: "PROCESSING" });
        return {
          parentLead,
          ...lead,
        };
      }
    }
  },
});

export const create = mutation({
  args: {
    name: v.optional(v.string()),
    instaUsername: v.optional(v.string()),
    parentLeadId: v.optional(v.id("leads")),
    source: v.optional(
      v.union(
        v.literal("SUGGESTED"),
        v.literal("FOLLOWED"),
        v.literal("NEITHER"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    const isChildLead = Boolean(args.parentLeadId);

    const leadId = await ctx.db.insert("leads", {
      name: args.name,
      instaUsername: args.instaUsername,
      parentLeadId: args.parentLeadId,
      source: args.source ?? "NEITHER",
      validationStatus: isChildLead ? "PENDING" : "VALIDATED",
      status: "IDLE",
      isFilled: false,
      followUps: [],
    });
    console.log("lead created, ", leadId);
    return leadId;
  },
});

export const resetProcessingToIdle = mutation({
  args: {},
  handler: async (ctx) => {
    const processingLeads = await ctx.db
      .query("leads")
      .filter((q) => q.eq(q.field("status"), "PROCESSING"))
      .collect();

    await Promise.all(
      processingLeads.map((lead) => ctx.db.patch(lead._id, { status: "IDLE" })),
    );

    return processingLeads.length;
  },
});

export const update = mutation({
  args: {
    leadId: v.id("leads"),
    patch: partial(schema.tables.leads.validator),
  },
  handler: async (ctx, args) => {
    try {
      await ctx.db.patch(args.leadId, args.patch);
      return args.leadId;
    } catch (e) {
      console.log("updating lead failed", e);
      return null;
    }
  },
});

export const deleteLead = mutation({
  args: {
    leadId: v.id("leads"),
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.leadId);
    return args.leadId;
  },
});
