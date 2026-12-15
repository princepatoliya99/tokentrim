import type { WorkloadLineInput } from "@/lib/types";

/**
 * The one-click sample workload: a support chatbot on a flagship model
 * plus a nightly classification job that could obviously batch. Model IDs
 * are real registry IDs (src/lib/data/models.ts) — the engine prices these
 * lines exactly like any user-entered line, nothing is hard-coded.
 */
export const SAMPLE_LINES: WorkloadLineInput[] = [
  {
    id: "sample-support-chat",
    label: "Customer support chat",
    modelId: "claude-opus-5-5",
    requestsPerMonth: 40_000,
    avgInputTokens: 1_500,
    avgOutputTokens: 450,
    taskType: "chat",
    quality: "good-enough",
    prefixPercent: 70,
    batchablePercent: 0,
  },
  {
    id: "sample-nightly-tagging",
    label: "Nightly ticket tagging",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 200_000,
    avgInputTokens: 800,
    avgOutputTokens: 60,
    taskType: "classification-extraction",
    quality: "good-enough",
    prefixPercent: 40,
    batchablePercent: 90,
  },
];

/** Plain-English version of the same sample, for the Describe tab. */
export const sampleDescribeText =
  "We run a customer support chatbot on Claude Opus 5.5, about 40,000 " +
  "conversations a month. Each request sends roughly 1,500 input tokens " +
  "(mostly the same system prompt and help-centre context) and gets back " +
  "about 450 tokens. Separately, every night we tag and classify around " +
  "200,000 support tickets with GPT-6.3 Astra — about 800 tokens in and " +
  "60 tokens out each — and those can wait until morning.";
