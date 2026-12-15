/**
 * Browser-side API client.
 *
 * Failure philosophy (docs/DECISIONS.md): the audit must never dead-end.
 * - Intake failing (network, 404, bad payload) returns a manual-fallback
 *   signal with a human reason — the UI morphs to the fill-in form and
 *   keeps the user's text. No local guessing of workload lines.
 * - Report creation failing for any reason computes the report locally
 *   with the real engine (id: null, source: "local"), so the results
 *   page always has honest numbers to show.
 * - Lead/notify report ok/error plainly; analytics is fire-and-forget.
 *
 * Response parsing is deliberately tolerant about envelope shape
 * ({ id, result } vs { reportId, report } vs bare result) so the client
 * and the route handlers can evolve independently.
 */

import { nanoid } from "nanoid";

import { getModel } from "@/lib/data/models";
import { calculateReport } from "@/lib/engine";
import type { EngineOptions, ReportResult, WorkloadLineInput } from "@/lib/types";
import type { Lead, Notify } from "@/lib/validation";

export type IntakeResult =
  | {
      ok: true;
      lines: WorkloadLineInput[];
      inferredByLineId: Record<string, string[]>;
      warnings: string[];
      demo?: boolean;
    }
  | { ok: false; fallback: "manual"; reason: string };

export interface CreateReportResult {
  id: string | null;
  result: ReportResult;
  source: "api" | "local";
}

export type LeadPayload = Lead | Record<string, unknown>;
export type NotifyPayload = Notify | Record<string, unknown>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function errorMessage(body: unknown, status: number): string {
  if (isRecord(body)) {
    for (const key of ["reason", "error", "message"]) {
      const value = body[key];
      if (typeof value === "string" && value.trim().length > 0) return value;
    }
  }
  if (status === 404) return "The intake service is not available right now.";
  if (status === 429)
    return "Too many requests just now — give it a minute, or fill in the form below.";
  return `The intake service returned an error (${status}).`;
}

/**
 * Normalise one line from the intake API. Accepts both the raw LLM shape
 * (modelName + nullable modelId + inferredFields) and an already-mapped
 * WorkloadLineInput. An unmapped model stays as "" so review gating
 * (canConfirm) forces the user to pick one — never silently substituted.
 */
function normaliseIntakeLine(
  raw: unknown,
  index: number,
): { line: WorkloadLineInput; inferred: string[] } | null {
  if (!isRecord(raw)) return null;
  const id = typeof raw.id === "string" && raw.id.length > 0 ? raw.id : `intake-${nanoid(8)}`;
  const modelId = typeof raw.modelId === "string" && getModel(raw.modelId) ? raw.modelId : "";
  const inferred = Array.isArray(raw.inferredFields)
    ? raw.inferredFields.filter((f): f is string => typeof f === "string")
    : [];
  if (modelId === "" && !inferred.includes("modelId")) inferred.push("modelId");

  const taskTypes = [
    "chat",
    "classification-extraction",
    "summarisation",
    "code-generation",
    "rag-qa",
    "agentic-multi-step",
  ] as const;
  const qualities = ["must-stay-frontier", "good-enough", "cheapest-that-works"] as const;

  return {
    inferred,
    line: {
      id,
      label:
        typeof raw.label === "string" && raw.label.trim().length > 0
          ? raw.label.trim().slice(0, 120)
          : `Workload ${index + 1}`,
      modelId,
      requestsPerMonth: asNumber(raw.requestsPerMonth, 0),
      avgInputTokens: asNumber(raw.avgInputTokens, 0),
      avgOutputTokens: asNumber(raw.avgOutputTokens, 0),
      taskType: taskTypes.includes(raw.taskType as (typeof taskTypes)[number])
        ? (raw.taskType as WorkloadLineInput["taskType"])
        : "chat",
      quality: qualities.includes(raw.quality as (typeof qualities)[number])
        ? (raw.quality as WorkloadLineInput["quality"])
        : "good-enough",
      prefixPercent: asNumber(raw.prefixPercent, 0),
      batchablePercent: asNumber(raw.batchablePercent, 0),
    },
  };
}

export async function runIntake(text: string): Promise<IntakeResult> {
  let response: Response;
  try {
    response = await fetch("/api/intake", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
  } catch {
    return {
      ok: false,
      fallback: "manual",
      reason:
        "We could not reach the intake service. Your text is saved below — fill in the lines and you are done.",
    };
  }

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok || (isRecord(body) && body.ok === false)) {
    return { ok: false, fallback: "manual", reason: errorMessage(body, response.status) };
  }
  if (!isRecord(body) || !Array.isArray(body.lines) || body.lines.length === 0) {
    return {
      ok: false,
      fallback: "manual",
      reason:
        "We could not pull workload lines out of that description. Your text is saved below — fill in the lines and you are done.",
    };
  }

  const lines: WorkloadLineInput[] = [];
  const inferredByLineId: Record<string, string[]> = {};
  body.lines.slice(0, 10).forEach((raw, index) => {
    const normalised = normaliseIntakeLine(raw, index);
    if (!normalised) return;
    lines.push(normalised.line);
    if (normalised.inferred.length > 0) {
      inferredByLineId[normalised.line.id] = normalised.inferred;
    }
  });

  // A server-provided inferred map wins over per-line derivation.
  if (isRecord(body.inferredByLineId)) {
    for (const [lineId, fields] of Object.entries(body.inferredByLineId)) {
      if (Array.isArray(fields)) {
        inferredByLineId[lineId] = fields.filter((f): f is string => typeof f === "string");
      }
    }
  }

  if (lines.length === 0) {
    return {
      ok: false,
      fallback: "manual",
      reason:
        "We could not pull workload lines out of that description. Your text is saved below — fill in the lines and you are done.",
    };
  }

  return {
    ok: true,
    lines,
    inferredByLineId,
    warnings: Array.isArray(body.warnings)
      ? body.warnings.filter((w): w is string => typeof w === "string")
      : [],
    demo: body.demo === true ? true : undefined,
  };
}

function looksLikeReportResult(value: unknown): value is ReportResult {
  return (
    isRecord(value) &&
    Array.isArray(value.lines) &&
    typeof value.currentMonthly === "number" &&
    typeof value.optimisedMonthly === "number"
  );
}

export async function createReport(
  lines: WorkloadLineInput[],
  opts?: { source?: "manual" | "llm_assisted"; options?: EngineOptions },
): Promise<CreateReportResult> {
  try {
    const response = await fetch("/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lines, source: opts?.source, options: opts?.options }),
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok || !isRecord(body) || body.ok === false) {
      throw new Error("report api unavailable");
    }
    const id =
      typeof body.id === "string"
        ? body.id
        : typeof body.reportId === "string"
          ? body.reportId
          : null;
    const result = looksLikeReportResult(body.result)
      ? body.result
      : looksLikeReportResult(body.report)
        ? body.report
        : looksLikeReportResult(body)
          ? body
          : null;
    if (id === null && result === null) throw new Error("empty report response");
    return {
      id,
      // Server saved it but sent no numbers back: price locally with the
      // same engine so the results page never waits on a second fetch.
      result: result ?? calculateReport(lines, opts?.options),
      source: "api",
    };
  } catch {
    return { id: null, result: calculateReport(lines, opts?.options), source: "local" };
  }
}

async function postJson(
  path: string,
  payload: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok || (isRecord(body) && body.ok === false)) {
      return { ok: false, error: errorMessage(body, response.status) };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Network error — please try again." };
  }
}

export function submitLead(payload: LeadPayload): Promise<{ ok: boolean; error?: string }> {
  return postJson("/api/lead", payload as Record<string, unknown>);
}

export function submitNotify(payload: NotifyPayload): Promise<{ ok: boolean; error?: string }> {
  return postJson("/api/notify", payload as Record<string, unknown>);
}

/** Fire-and-forget analytics. Never blocks, never throws, never retries. */
export function trackEvent(name: string, props?: Record<string, unknown>): void {
  try {
    void fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, props: props ?? {} }),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Analytics must never break the product.
  }
}
