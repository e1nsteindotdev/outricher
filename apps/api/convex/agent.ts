// convex/agent.ts
import { components } from "./_generated/api";
import { Agent } from "@convex-dev/agent";
import { google } from "@ai-sdk/google";

export const classifierAgent = new Agent(components.agent, {
  name: "Classifier",
  languageModel: google.chat("gemini-3-flash-preview"),
});
