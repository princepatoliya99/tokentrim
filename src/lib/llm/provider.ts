/**
 * LLM intake provider — plain English in, validated workload lines out.
 *
 * Modes:
 * - Real: LLM_API_KEY set → OpenAI-compatible chat completions
 *   (LLM_BASE_URL, default https://api.openai.com/v1; LLM_MODEL,
 *   default "gpt-4o-mini" — set LLM_MODEL in env to the current cheap
 *   structured-JSON model for your provider; the default is only a
 *   safe placeholder). Temperature 0.1, max_tokens 900, 8s timeout,
 *   JSON-object response format with a plain retry if the provider
 *   rejects it (400), and one retry when output fails validation.
 * - Demo: no key → the heuristic parser in ./demo-parser, flagged
 *   `demo: true`. The whole flow works with zero keys.
 *
 * The user text is only ever sent inside the delimited <workload>
 * block built by llm/validation (prompt-injection boundary); output is
 * always re-validated with parseIntakeOutput before use. The LLM never
 * sees prices and never does cost math.
 */

import { nanoid } from "nanoid";

import { MODELS, getModel } from "@/lib/data/models";
import { env } from "@/lib/env";
import type { WorkloadLineInput } from "@/lib/types";
import type { InferredField, IntakeOutput } from "@/lib/validation";
import { intakeLineToWorkloadLine, mapModelName, parseIntakeOutput } from "@/lib/validation/intake";
import { parseDemoIntake } from "./demo-parser";
import { buildIntakeSystemPrompt, buildIntakeUserPrompt } from "./validation";

export type IntakeMode = "disabled" | "demo" | "llm";

/** Pure mode decision, extracted for tests and the health endpoint. */
export function decideIntakeMode(input: { aiEnabled: boolean; hasApiKey: boolean }): IntakeMode {
  if (!input.aiEnabled) return "disabled";
  return input.hasApiKey ? "llm" : "demo";
}

export function currentIntakeMode(): IntakeMode {
  return decideIntakeMode({ aiEnabled: env.AI_ENABLED, hasApiKey: Boolean(env.LLM_API_KEY) });
}

export class IntakeProviderError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "IntakeProviderError";
    this.code = code;
  }
}

/* ------------------------------------------------------------------ */
/* Cost estimation for the spend ledger                                */
/* ------------------------------------------------------------------ */

/**
 * Conservative assumed prices for a cheap extraction model. The ledger
 * only needs a safe upper bound to enforce the daily cap, not billing
 * accuracy; provider-reported usage tokens are priced at these rates.
 */
const ASSUMED_INPUT_USD_PER_1M = 1;
const ASSUMED_OUTPUT_USD_PER_1M = 4;
const MAX_OUTPUT_TOKENS = 3000;
/** System prompt (catalogue list included) is roughly this many tokens. */
const SYSTEM_PROMPT_TOKENS = 1500;

export function estimateIntakeCostUsd(text: string): number {
  const inputTokens = SYSTEM_PROMPT_TOKENS + Math.ceil(text.length / 4);
  return (
    (inputTokens / 1_000_000) * ASSUMED_INPUT_USD_PER_1M +
    (MAX_OUTPUT_TOKENS / 1_000_000) * ASSUMED_OUTPUT_USD_PER_1M
  );
}

function costFromUsage(
  usage: { prompt_tokens?: number; completion_tokens?: number } | undefined,
): number | null {
  if (!usage || typeof usage.prompt_tokens !== "number") return null;
  const completion = typeof usage.completion_tokens === "number" ? usage.completion_tokens : 0;
  return (
    (usage.prompt_tokens / 1_000_000) * ASSUMED_INPUT_USD_PER_1M +
    (completion / 1_000_000) * ASSUMED_OUTPUT_USD_PER_1M
  );
}

/* ------------------------------------------------------------------ */
/* Provider call                                                       */
/* ------------------------------------------------------------------ */

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface ChatCompletionResponse {
  choices?: { message?: { content?: string | null; reasoning_content?: string | null } }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

const TIMEOUT_MS = 8_000;

async function callChatCompletions(
  messages: ChatMessage[],
  useJsonMode: boolean,
): Promise<{ content: string; usageCostUsd: number | null }> {
  // LLM_BASE_URL is read directly: it is not part of the validated env
  // schema (src/lib/env.ts) yet. Any OpenAI-compatible endpoint works.
  const baseUrl = (process.env.LLM_BASE_URL?.trim() || "https://api.openai.com/v1").replace(
    /\/$/,
    "",
  );
  // NOTE: set LLM_MODEL in env to your provider's current cheap model.
  const model = env.LLM_MODEL || "gpt-4o-mini";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${env.LLM_API_KEY as string}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.1,
        max_tokens: MAX_OUTPUT_TOKENS,
        ...(useJsonMode ? { response_format: { type: "json_object" } } : {}),
      }),
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new IntakeProviderError("LLM_TIMEOUT", "The intake model timed out after 8s.");
    }
    throw new IntakeProviderError("LLM_UNREACHABLE", "Could not reach the intake model.");
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    // Signal the caller to retry without JSON mode on a 400.
    if (response.status === 400 && useJsonMode) {
      throw new IntakeProviderError("LLM_JSON_MODE_REJECTED", "Provider rejected JSON mode.");
    }
    throw new IntakeProviderError(
      "LLM_PROVIDER_ERROR",
      `Intake provider returned HTTP ${response.status}.`,
    );
  }

  const data = (await response.json()) as ChatCompletionResponse;
  const msg = data.choices?.[0]?.message;
  const content = msg?.content || msg?.reasoning_content;
  if (!content) {
    throw new IntakeProviderError("LLM_EMPTY_RESPONSE", "Intake model returned no content.");
  }
  return { content, usageCostUsd: costFromUsage(data.usage) };
}

export interface ExtractResult {
  output: IntakeOutput;
  demo: boolean;
  /** Estimated USD cost of the call(s), for spend-ledger settlement. */
  actualCostUsd: number;
}

/**
 * Extract workload lines from plain English. Throws IntakeProviderError
 * on provider/validation failure — the route turns that into the
 * manual-form fallback. Demo mode never throws.
 */
export async function extractWorkload(text: string): Promise<ExtractResult> {
  if (!env.LLM_API_KEY) {
    const demo = parseDemoIntake(text);
    return { output: { lines: demo.lines, warnings: demo.warnings }, demo: true, actualCostUsd: 0 };
  }

  const messages: ChatMessage[] = [
    { role: "system", content: buildIntakeSystemPrompt(MODELS) },
    { role: "user", content: buildIntakeUserPrompt(text) },
  ];

  let totalCost = 0;
  let lastError = "unknown";
  // Attempt 1, plus exactly one retry on parse/validation failure.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let content: string;
    try {
      const result = await callChatCompletions(messages, true);
      content = result.content;
      totalCost += result.usageCostUsd ?? estimateIntakeCostUsd(text);
    } catch (error) {
      if (error instanceof IntakeProviderError && error.code === "LLM_JSON_MODE_REJECTED") {
        const result = await callChatCompletions(messages, false);
        content = result.content;
        totalCost += result.usageCostUsd ?? estimateIntakeCostUsd(text);
      } else {
        throw error;
      }
    }

    const parsed = parseIntakeOutput(content);
    if (parsed.ok) {
      return { output: parsed.data, demo: false, actualCostUsd: totalCost };
    }
    lastError = parsed.error;
    if (attempt === 0) {
      messages.push(
        { role: "assistant", content },
        {
          role: "user",
          content: `That output failed validation: ${parsed.error}. Return ONLY the corrected JSON object in the exact shape from the system prompt.`,
        },
      );
    }
  }
  throw new IntakeProviderError(
    "LLM_INVALID_OUTPUT",
    `Intake model output failed validation twice: ${lastError}`,
  );
}

/* ------------------------------------------------------------------ */
/* Conversion to engine-ready lines                                    */
/* ------------------------------------------------------------------ */

export interface BuiltIntakeLines {
  lines: WorkloadLineInput[];
  /** Inferred/unconfirmed field names per line id, for review badges. */
  inferredByLineId: Record<string, InferredField[]>;
  warnings: string[];
}

/** Fallback when no model can be matched: first flagship, flagged inferred. */
function defaultModelId(): string {
  return MODELS.find((model) => model.familyTier === "flagship")?.id ?? (MODELS[0]?.id as string);
}

/**
 * Turn validated intake output into WorkloadLineInput[] for the review
 * screen. Model resolution per line: a catalogue-valid LLM modelId is
 * kept; otherwise the user's modelName is fuzzy-mapped (always marked
 * inferred); otherwise a flagship default is suggested with a warning.
 * Nothing here is auto-confirmed — inferredByLineId drives the badges.
 */
export function buildWorkloadLines(output: IntakeOutput): BuiltIntakeLines {
  const warnings = [...output.warnings];
  const inferredByLineId: Record<string, InferredField[]> = {};

  const lines = output.lines.map((line) => {
    const id = nanoid(10);
    const inferred = new Set<InferredField>(line.inferredFields);

    let modelId: string;
    if (line.modelId && getModel(line.modelId)) {
      modelId = line.modelId;
    } else {
      const mapped = mapModelName(line.modelName);
      if (mapped) {
        modelId = mapped.modelId;
        inferred.add("modelId");
      } else {
        modelId = defaultModelId();
        inferred.add("modelId");
        warnings.push(
          `"${line.label}": model not recognised${line.modelName ? ` ("${line.modelName}")` : ""} — a flagship default is pre-selected, please confirm the model.`,
        );
      }
    }

    inferredByLineId[id] = [...inferred];
    return intakeLineToWorkloadLine(line, id, modelId);
  });

  return { lines, inferredByLineId, warnings: warnings.slice(0, 10) };
}
