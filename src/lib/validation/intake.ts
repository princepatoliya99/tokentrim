/**
 * LLM intake output handling: strict parsing/validation of whatever the
 * extraction model returns, plus fuzzy mapping of a user-named model
 * ("GPT-4-class", "Claude Sonnet", …) onto the catalogue.
 *
 * Failure mode is always safe: malformed output returns
 * `{ ok: false }` so the caller can retry once and then fall back to
 * the manual form. Nothing here guesses cost figures — the LLM only
 * extracts workload lines for human review.
 */

import { MODELS, type ModelInfo } from "@/lib/data/models";
import type { WorkloadLineInput } from "@/lib/types";

import {
  intakeOutputSchema,
  type InferredField,
  type IntakeLine,
  type IntakeOutput,
} from "./index";

export type ParseIntakeResult = { ok: true; data: IntakeOutput } | { ok: false; error: string };

function stripControlChars(value: string): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normaliseLine(line: IntakeLine): IntakeLine {
  const inferred = new Set<InferredField>(line.inferredFields);
  // A null modelId means the model still has to be picked by the user,
  // so it is by definition inferred/unconfirmed (SRS §8.3 rule 3).
  if (line.modelId === null) inferred.add("modelId");
  return {
    ...line,
    label: stripControlChars(line.label),
    modelName: line.modelName === null ? null : stripControlChars(line.modelName),
    inferredFields: [...inferred],
  };
}

/**
 * Parse and validate raw LLM intake output. Accepts an already-parsed
 * object or a JSON string (markdown code fences are tolerated).
 * Returns `{ ok: false, error }` for non-JSON, schema violations
 * (bad enums, out-of-range numbers, 0 or >10 lines, …) — the caller's
 * signal to retry once, then fall back to the manual form.
 */
export function parseIntakeOutput(input: unknown): ParseIntakeResult {
  let candidate: unknown = input;

  if (typeof input === "string") {
    const text = input
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
    if (text.length === 0) {
      return { ok: false, error: "Intake output was empty." };
    }
    try {
      candidate = JSON.parse(text);
    } catch {
      return { ok: false, error: "Intake output was not valid JSON." };
    }
  }

  const parsed = intakeOutputSchema.safeParse(candidate);
  if (!parsed.success) {
    const details = parsed.error.issues
      .slice(0, 5)
      .map((issue) => {
        const path = issue.path.join(".");
        return path ? `${path}: ${issue.message}` : issue.message;
      })
      .join("; ");
    return {
      ok: false,
      error: `Intake output failed validation: ${details}`,
    };
  }

  return {
    ok: true,
    data: {
      lines: parsed.data.lines.map(normaliseLine),
      warnings: parsed.data.warnings.map(stripControlChars),
    },
  };
}

/* ------------------------------------------------------------------ */
/* Fuzzy model-name mapping                                            */
/* ------------------------------------------------------------------ */

export interface MappedModel {
  modelId: string;
  /** Always true: a fuzzy match is a suggestion, never auto-confirmed. */
  inferred: true;
}

const GENERIC_TOKENS = new Set([
  "class",
  "model",
  "models",
  "api",
  "ai",
  "the",
  "a",
  "an",
  "equivalent",
  "like",
  "series",
  "family",
  "frontier",
  "unknown",
  "some",
  "other",
]);

/** Lowercase alphanumeric-only form: "GPT-4o mini" → "gpt4omini". */
function canonical(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function tokens(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/([a-z])([0-9])/g, "$1 $2")
    .replace(/([0-9])([a-z])/g, "$1 $2")
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 0 && !GENERIC_TOKENS.has(token));
}

/**
 * Map a free-text model name onto the catalogue.
 *
 * Handles exact IDs/names, "-class"-style suffixes ("GPT-4-class" →
 * the closest GPT-4-family model), partial names ("Claude Sonnet",
 * "Sonnet") and token overlap. Returns `null` when nothing matches
 * confidently — the user then picks the model themselves. A successful
 * match is always flagged `inferred: true`: it is a suggestion for the
 * review screen, never a confirmed value.
 */
export function mapModelName(
  name: string | null | undefined,
  catalogue: readonly ModelInfo[] = MODELS,
): MappedModel | null {
  if (!name || catalogue.length === 0) return null;

  const rawCanonical = canonical(name);
  // "gpt4class" → "gpt4", "claudesonnetlike" → "claudesonnet", …
  const inputCanonical = rawCanonical.replace(/(class|equivalent|like|series|family|model)$/, "");
  const inputTokens = tokens(name);
  if (inputCanonical.length < 3 || inputTokens.length === 0) return null;

  interface Scored {
    model: ModelInfo;
    score: number;
    lengthDiff: number;
  }
  const scored: Scored[] = [];

  for (const model of catalogue) {
    const candidates = [canonical(model.id), canonical(model.name)];
    let bestScore = 0;
    let bestLengthDiff = Number.POSITIVE_INFINITY;

    for (const candidate of candidates) {
      if (candidate.length === 0) continue;
      const lengthDiff = Math.abs(candidate.length - inputCanonical.length);
      if (candidate === inputCanonical) {
        bestScore = Math.max(bestScore, 100);
        bestLengthDiff = 0;
      } else if (candidate.startsWith(inputCanonical) || inputCanonical.startsWith(candidate)) {
        // Partial name: prefer the closest-length (least extra) model,
        // so "GPT-4-class" lands on the base GPT-4-family model rather
        // than its mini variant.
        bestScore = Math.max(bestScore, 80);
        bestLengthDiff = Math.min(bestLengthDiff, lengthDiff);
      } else if (candidate.includes(inputCanonical)) {
        bestScore = Math.max(bestScore, 60);
        bestLengthDiff = Math.min(bestLengthDiff, lengthDiff);
      }
    }

    if (bestScore === 0) {
      const modelTokens = new Set([
        ...tokens(model.id),
        ...tokens(model.name),
        ...tokens(model.providerLabel),
      ]);
      const matched = inputTokens.filter((token) => modelTokens.has(token)).length;
      if (matched > 0) {
        const coverage = matched / inputTokens.length;
        // Require at least half the distinctive tokens to match, so
        // "some frontier model" and friends stay unmapped.
        if (coverage >= 0.5) {
          bestScore = 40 * coverage;
          bestLengthDiff = Math.abs(canonical(model.name).length - inputCanonical.length);
        }
      }
    }

    if (bestScore > 0) {
      scored.push({ model, score: bestScore, lengthDiff: bestLengthDiff });
    }
  }

  if (scored.length === 0) return null;
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.lengthDiff !== b.lengthDiff) return a.lengthDiff - b.lengthDiff;
    return a.model.name.localeCompare(b.model.name);
  });

  const winner = scored[0];
  if (!winner) return null;
  return { modelId: winner.model.id, inferred: true };
}

/* ------------------------------------------------------------------ */
/* Conversion to a workload line                                       */
/* ------------------------------------------------------------------ */

/**
 * Convert a reviewed intake line into an engine-ready workload line.
 * `modelId` is the confirmed catalogue ID (from the LLM, a fuzzy
 * suggestion the user accepted, or a manual pick).
 */
export function intakeLineToWorkloadLine(
  line: IntakeLine,
  id: string,
  modelId: string,
): WorkloadLineInput {
  return {
    id,
    label: line.label,
    modelId,
    requestsPerMonth: line.requestsPerMonth,
    avgInputTokens: line.avgInputTokens,
    avgOutputTokens: line.avgOutputTokens,
    taskType: line.taskType,
    quality: line.quality,
    prefixPercent: line.prefixPercent,
    batchablePercent: line.batchablePercent,
  };
}
