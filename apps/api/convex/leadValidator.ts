import { action } from "./_generated/server";
import { z } from "zod/v3";
import { createThread } from "@convex-dev/agent";
import { api, components } from "./_generated/api";
import { classifierAgent } from "./agent";
import { v, Infer } from "convex/values";

export const statusEnum = v.union(v.literal("VALIDATED"), v.literal("REFUSED"));

const CREATE_THREAD_TIMEOUT_MS = 10_000;
const CONTINUE_THREAD_TIMEOUT_MS = 10_000;
const GENERATE_OBJECT_TIMEOUT_MS = 45_000;

export type Status = Infer<typeof statusEnum>;

const serializeError = (errorValue: unknown) => {
  if (errorValue instanceof Error) {
    return {
      name: errorValue.name,
      message: errorValue.message,
      stack: errorValue.stack,
    };
  }

  return {
    name: "UnknownError",
    message: String(errorValue),
  };
};

const withTimeout = async <T>(
  promise: Promise<T>,
  timeoutMs: number,
  label: string,
): Promise<T> => {
  let timeoutHandle: ReturnType<typeof setTimeout> | null = null;

  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timeoutHandle = setTimeout(() => {
          reject(new Error(`${label} timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timeoutHandle !== null) {
      clearTimeout(timeoutHandle);
    }
  }
};

export const classifyPerson = action({
  args: {
    leadId: v.id("leads"),
  },
  // Enforce the enum at runtime + give a precise TS return type
  returns: statusEnum,
  handler: async (ctx, { leadId }): Promise<Status> => {
    const startedAt = Date.now();
    const leadIdValue = String(leadId);
    const lead = await ctx.runQuery(api.leads.getById, { leadId });

    console.info("validating lead started", {
      username: lead?.instaUsername,
    });

    if (!lead) {
      console.warn("[leadValidator.classifyPerson] lead not found", {
        leadId: leadIdValue,
      });
      return "REFUSED";
    }

    const username = lead.instaUsername ?? lead.name ?? "";
    const bio = lead.bio ?? "";
    const bioLinks = lead.bioLinks ?? [];

    console.info("lead data", {
      leadId: leadIdValue,
      username,
      bioLength: bio.length,
      bioLinksCount: bioLinks.length,
      elapsedMs: Date.now() - startedAt,
    });

    if (!bio.trim() && bioLinks.length === 0) {
      console.info("[leadValidator.classifyPerson] refused before agent call", {
        leadId: leadIdValue,
        reason: "missing_bio_and_links",
      });
      return "REFUSED";
    }

    const normalizedBio = bio.toLowerCase();
    const offerKeywords = [
      "business",
      "scaling",
      "coach",
      "coaching",
      "mentor",
      "mentoring",
      "consultant",
      "consulting",
      "1:1",
      "1-1",
      "one on one",
      "course",
      "program",
      "agency",
      "clients",
      "help you",
    ];
    const ctaKeywords = [
      "dm me",
      "message me",
      "book",
      "apply",
      "join",
      "call",
      "link in bio",
      "learn more",
      "work with me",
    ];

    const matchedOfferKeywords = offerKeywords.filter((keyword) =>
      normalizedBio.includes(keyword),
    );
    const matchedCtaKeywords = ctaKeywords.filter((keyword) =>
      normalizedBio.includes(keyword),
    );

    try {
      const threadId = await withTimeout(
        createThread(ctx, components.agent),
        CREATE_THREAD_TIMEOUT_MS,
        "createThread",
      );

      console.info("[leadValidator.classifyPerson] thread created", {
        leadId: leadIdValue,
        threadId,
        elapsedMs: Date.now() - startedAt,
      });

      const { thread } = await withTimeout(
        classifierAgent.continueThread(ctx, { threadId }),
        CONTINUE_THREAD_TIMEOUT_MS,
        "continueThread",
      );

      console.info("[leadValidator.classifyPerson] thread continued", {
        leadId: leadIdValue,
        threadId,
        elapsedMs: Date.now() - startedAt,
      });

      const generationStartedAt = Date.now();
      const result = await withTimeout(
        thread.generateObject({
          prompt: `You are qualifying Instagram leads for outbound sales.
      Decide if this person is likely selling an offer (coaching, consulting, mentoring, info products, services) and should be contacted.

      Return VALIDATED only when BOTH are true:
      1) Their bio suggests they sell or deliver an offer (examples: business growth, scaling, coaching, mentoring, 1:1, consulting, program, course, services).
      2) There is a clear call-to-action to buy/contact (examples: DM me, book/apply/join/call) OR they have at least one link in bio.

      If either condition is missing, return REFUSED.

      Username: ${username}
      Bio: ${bio}
      Bio links: ${bioLinks.length > 0 ? bioLinks.join(", ") : "none"}
      Matched offer keywords: ${matchedOfferKeywords.length > 0 ? matchedOfferKeywords.join(", ") : "none"}
      Matched CTA keywords: ${matchedCtaKeywords.length > 0 ? matchedCtaKeywords.join(", ") : "none"}

      Return JSON only.`,
          schema: z.object({
            status: z.enum(["VALIDATED", "REFUSED"]),
          }),
        }),
        GENERATE_OBJECT_TIMEOUT_MS,
        "thread.generateObject",
      );

      const choice = result.object.status as Status;
      console.info("lead validation completed ", {
        username: lead.instaUsername,
        status: choice,
        generationMs: Date.now() - generationStartedAt,
        elapsedMs: Date.now() - startedAt,
      });
      return choice;
    } catch (errorValue) {
      console.error("[leadValidator.classifyPerson] agent call failed", {
        leadId: leadIdValue,
        username,
        matchedOfferKeywords,
        matchedCtaKeywords,
        elapsedMs: Date.now() - startedAt,
        error: serializeError(errorValue),
      });
      return "REFUSED";
    }
  },
});
