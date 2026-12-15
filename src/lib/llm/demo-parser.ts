/**
 * Demo-mode intake parser — used when no LLM_API_KEY is configured, so
 * the plain-English flow works end-to-end with zero keys.
 *
 * This is a deliberately simple, transparent heuristic extractor
 * (regexes over volumes, model names, task keywords), NOT a language
 * model. Every value it cannot read directly from the text is listed
 * in `inferredFields`, the result is flagged `demo: true`, and the UI
 * must label it as demo parsing. The review screen is where the user
 * corrects it — same contract as real LLM output (`IntakeOutput`).
 */

import type { QualityRequirement, TaskType } from "@/lib/types";
import type { InferredField, IntakeLine, IntakeOutput } from "@/lib/validation";
import { mapModelName } from "@/lib/validation/intake";

export interface DemoIntakeResult extends IntakeOutput {
  demo: true;
}

/** Token defaults per task — mirrors the LLM prompt's estimates. */
const TASK_TOKEN_DEFAULTS: Record<TaskType, { input: number; output: number }> = {
  chat: { input: 2000, output: 400 },
  "classification-extraction": { input: 800, output: 100 },
  summarisation: { input: 4000, output: 500 },
  "code-generation": { input: 3000, output: 800 },
  "rag-qa": { input: 3000, output: 400 },
  "agentic-multi-step": { input: 8000, output: 1000 },
};

const TASK_PATTERNS: { task: TaskType; pattern: RegExp; label: string }[] = [
  {
    task: "classification-extraction",
    pattern:
      /\b(classif\w*|tagging|tag(s|ged)?|extract\w*|categor\w*|label+ing|moderation|sentiment|routing tickets?)\b/i,
    label: "Classification / extraction",
  },
  {
    task: "summarisation",
    pattern: /\b(summar\w*|digest|tldr|condense)\b/i,
    label: "Summarisation",
  },
  {
    task: "code-generation",
    pattern: /\b(code|coding|developer|programming|autocomplete|copilot)\b/i,
    label: "Code generation",
  },
  {
    task: "rag-qa",
    pattern: /\b(rag|retrieval|knowledge base|docs? (qa|q&a|search)|search over|embeddings?)\b/i,
    label: "RAG / docs Q&A",
  },
  {
    task: "agentic-multi-step",
    pattern: /\b(agent\w*|multi[- ]step|tool[- ]use|workflow automation)\b/i,
    label: "Agentic workflow",
  },
  {
    task: "chat",
    pattern: /\b(chat\w*|support|assistant|bot|conversation\w*|helpdesk|customer service)\b/i,
    label: "Chat / support bot",
  },
];

/** Model phrases, most specific first. Capture is the user's own wording. */
const MODEL_PATTERNS: RegExp[] = [
  /\bgpt[- ]?4o[- ]?mini\b/i,
  /\bgpt[- ]?4o\b/i,
  /\bgpt[- ]?4(?:\.\d+)?(?:[- ]?class)?\b/i,
  /\bgpt[- ]?5(?:\.\d+)?\b/i,
  /\bgpt[- ]?6(?:\.\d+)?(?:[- ]?(?:astra|sol|terra|luna))?\b/i,
  /\bo[134](?:[- ]?mini)?\b/i,
  /\bclaude[- ]?(?:fable|opus|sonnet|haiku)(?:[- ]?\d(?:\.\d+)?)?\b/i,
  /\bclaude\b/i,
  /\bgemini[- ]?(?:\d(?:\.\d+)?)?[- ]?(?:flash[- ]?lite|flash|pro|neon|carbon|hydrogen)?\b/i,
  /\bmistral[- ]?(?:large|medium|small)?(?:[- ]?\d)?\b/i,
  /\bministral\b/i,
  /\bmagistral\b/i,
  /\bdeepseek(?:[- ]?(?:v\d(?:\.\d+)?|flash|pro))*\b/i,
  /\bllama[- ]?\d(?:\.\d+)?\b/i,
  /\bqwen[- ]?\d(?:\.\d+)?\b/i,
  /\bgpt[- ]?oss[- ]?\d+b?\b/i,
];

interface VolumeMatch {
  requestsPerMonth: number;
  index: number;
  /** True when a per-period was stated; false when assumed monthly. */
  periodStated: boolean;
}

const VOLUME_RE =
  /(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k|m|thousand|million)?\s*(?:requests?|reqs?|calls?|messages?|queries|chats?|conversations?|tickets?|documents?|docs?|emails?|jobs?|items?|users?)?\s*(?:(?:per|\/|a)\s*(month|mo|day|week|year|yr)\b|(monthly|daily|weekly|yearly)\b)?/gi;

function parseVolumes(segment: string): VolumeMatch[] {
  const volumes: VolumeMatch[] = [];
  for (const match of segment.matchAll(VOLUME_RE)) {
    const rawNumber = match[1];
    if (!rawNumber) continue;
    // Require either a magnitude suffix, a unit noun, or a period —
    // a bare number ("gpt 4", "3 models") is not a volume.
    const whole = match[0];
    const hasSignal =
      Boolean(match[2]) ||
      Boolean(match[3] ?? match[4]) ||
      /\b(requests?|reqs?|calls?|messages?|queries|chats?|conversations?|tickets?|documents?|docs?|emails?|jobs?|items?)\b/i.test(
        whole,
      );
    if (!hasSignal) continue;
    // Skip numbers that are part of a model name ("gpt-4", "llama 3").
    const before = segment.slice(Math.max(0, match.index - 12), match.index);
    if (/\b(gpt|claude|gemini|llama|qwen|mistral|deepseek|opus|sonnet|haiku)[- ]?$/i.test(before)) {
      continue;
    }
    let value = Number(rawNumber.replace(/,/g, ""));
    const suffix = match[2]?.toLowerCase();
    if (suffix === "k" || suffix === "thousand") value *= 1_000;
    if (suffix === "m" || suffix === "million") value *= 1_000_000;
    const period = (match[3] ?? match[4])?.toLowerCase();
    let perMonth = value;
    if (period === "day" || period === "daily") perMonth = value * 30;
    else if (period === "week" || period === "weekly") perMonth = value * 4.33;
    else if (period === "year" || period === "yr" || period === "yearly") perMonth = value / 12;
    volumes.push({
      requestsPerMonth: Math.round(perMonth),
      index: match.index,
      periodStated: Boolean(period),
    });
  }
  return volumes;
}

/**
 * Split text into workload segments: sentences first; a sentence with
 * several volumes is split at the clause boundary before each extra
 * volume ("…40k/month, and nightly tagging 200k/month").
 */
function splitSegments(text: string): string[] {
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+|;\s*/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  const segments: string[] = [];
  for (const sentence of sentences) {
    const volumes = parseVolumes(sentence);
    if (volumes.length <= 1) {
      segments.push(sentence);
      continue;
    }
    let start = 0;
    for (let i = 1; i < volumes.length; i += 1) {
      const volumeIndex = volumes[i]?.index ?? sentence.length;
      const clause = sentence.slice(start, volumeIndex);
      const boundary = Math.max(
        clause.lastIndexOf(", and "),
        clause.lastIndexOf(" and also "),
        clause.lastIndexOf(" plus "),
        clause.lastIndexOf(", "),
      );
      const cut = boundary > 0 ? start + boundary : volumeIndex;
      segments.push(sentence.slice(start, cut).trim());
      start = boundary > 0 ? cut : volumeIndex;
    }
    segments.push(sentence.slice(start).trim());
  }
  return segments.filter((segment) => segment.length > 0).slice(0, 10);
}

function parseTokenCount(segment: string, kind: "input" | "output"): number | null {
  const pattern =
    kind === "input"
      ? /(\d+(?:\.\d+)?)\s*(k)?\s*(?:input|prompt|context)\s*tokens?\b/i
      : /(\d+(?:\.\d+)?)\s*(k)?\s*(?:output|completion|response|generated)\s*tokens?\b/i;
  const match = pattern.exec(segment);
  if (!match?.[1]) return null;
  const value = Number(match[1]) * (match[2] ? 1000 : 1);
  return Math.round(value);
}

function parsePercent(segment: string, keywords: RegExp): number | null {
  const match = new RegExp(`(\\d{1,3})\\s*%[^.]{0,40}?${keywords.source}`, "i").exec(segment);
  if (match?.[1]) return Math.min(100, Number(match[1]));
  const reversed = new RegExp(`${keywords.source}[^.]{0,40}?(\\d{1,3})\\s*%`, "i").exec(segment);
  if (reversed?.[1]) return Math.min(100, Number(reversed[1]));
  return null;
}

function parseSegment(segment: string, fallbackLabel: string): IntakeLine {
  const inferred = new Set<InferredField>();

  // Task type
  const taskMatch = TASK_PATTERNS.find((entry) => entry.pattern.test(segment));
  const taskType: TaskType = taskMatch?.task ?? "chat";
  if (!taskMatch) inferred.add("taskType");

  // Label: prefer an explicit known phrase, else the task label.
  const labelPhrase =
    /\b(support bot|chat ?bot|customer support|help ?desk|nightly [a-z ]{0,30}?(?:tagging|classification|job|batch)|classification tagging|summar\w+ (?:job|pipeline)|code (?:generation|assistant)|docs? (?:qa|q&a|search)|rag (?:bot|pipeline|system))\b/i.exec(
      segment,
    )?.[1];
  const label = (labelPhrase ?? taskMatch?.label ?? fallbackLabel).trim();
  inferred.add("label");

  // Model
  let modelName: string | null = null;
  for (const pattern of MODEL_PATTERNS) {
    const match = pattern.exec(segment);
    if (match) {
      modelName = match[0].trim();
      break;
    }
  }
  const mapped = modelName ? mapModelName(modelName) : null;
  if (!modelName) inferred.add("modelName");
  // A fuzzy catalogue match is always a suggestion, never confirmed.
  inferred.add("modelId");

  // Volume
  const volumes = parseVolumes(segment);
  const volume = volumes[0];
  const requestsPerMonth = volume?.requestsPerMonth ?? 10_000;
  if (!volume || !volume.periodStated) inferred.add("requestsPerMonth");

  // Tokens
  const defaults = TASK_TOKEN_DEFAULTS[taskType];
  const statedInput = parseTokenCount(segment, "input");
  const statedOutput = parseTokenCount(segment, "output");
  const avgInputTokens = statedInput ?? defaults.input;
  const avgOutputTokens = statedOutput ?? defaults.output;
  if (statedInput === null) inferred.add("avgInputTokens");
  if (statedOutput === null) inferred.add("avgOutputTokens");

  // Repeated-prefix share
  const statedPrefix = parsePercent(segment, /(?:prefix|system prompt|shared context|cached)/);
  let prefixPercent: number;
  if (statedPrefix !== null) {
    prefixPercent = statedPrefix;
  } else if (
    /\blong (?:system )?prompt\b|\bbig system prompt\b|\blarge system prompt\b/i.test(segment)
  ) {
    prefixPercent = 60;
    inferred.add("prefixPercent");
  } else if (/\bsystem prompt\b|\bshared context\b|\bsame prompt\b/i.test(segment)) {
    prefixPercent = 40;
    inferred.add("prefixPercent");
  } else {
    prefixPercent = 10;
    inferred.add("prefixPercent");
  }

  // Batchable share
  const statedBatch = parsePercent(segment, /(?:batch\w*|nightly|offline)/);
  let batchablePercent: number;
  if (statedBatch !== null) {
    batchablePercent = statedBatch;
  } else if (/\b(nightly|batch|offline|overnight|can wait|not urgent|async)\b/i.test(segment)) {
    batchablePercent = 90;
    inferred.add("batchablePercent");
  } else if (/\b(real[- ]?time|live|instant|interactive)\b/i.test(segment)) {
    batchablePercent = 0;
    inferred.add("batchablePercent");
  } else {
    batchablePercent = taskType === "chat" || taskType === "agentic-multi-step" ? 0 : 20;
    inferred.add("batchablePercent");
  }

  // Quality requirement
  let quality: QualityRequirement = "good-enough";
  if (
    /\b(must stay|frontier|best (?:model|quality)|highest quality|top model|flagship)\b/i.test(
      segment,
    )
  ) {
    quality = "must-stay-frontier";
  } else if (/\b(cheapest|lowest cost|as cheap as possible)\b/i.test(segment)) {
    quality = "cheapest-that-works";
  } else {
    inferred.add("quality");
  }

  return {
    label: label.slice(0, 120),
    modelName,
    modelId: mapped?.modelId ?? null,
    requestsPerMonth,
    avgInputTokens,
    avgOutputTokens,
    taskType,
    quality,
    prefixPercent,
    batchablePercent,
    inferredFields: [...inferred],
  };
}

/**
 * Heuristic extraction for demo mode. Always returns at least one line
 * (a best-effort default with everything inferred) so the flow never
 * dead-ends; the review screen is where the user fixes it.
 */
export function parseDemoIntake(text: string): DemoIntakeResult {
  const segments = splitSegments(text);
  const lines = (segments.length > 0 ? segments : [text]).map((segment, index) =>
    parseSegment(segment, `Workload ${index + 1}`),
  );
  const warnings = [
    "Demo parser: no LLM key is configured, so these lines were extracted with simple keyword matching. Check every value before running the report.",
  ];
  if (lines.some((line) => line.modelId === null)) {
    warnings.push(
      "A model could not be matched to the catalogue — pick the closest one in review.",
    );
  }
  if (lines.some((line) => line.inferredFields.includes("requestsPerMonth"))) {
    warnings.push("Monthly volume was assumed where the text did not state a period.");
  }
  return { lines, warnings: warnings.slice(0, 10), demo: true };
}
