/**
 * POST /api/intake — plain-English workload description → draft lines
 * for the review screen.
 *
 * Fallback contract (client handles all of these by opening the manual
 * form with the text preserved):
 * - AI disabled (AI_ENABLED=false): 503 { error, code: "AI_DISABLED",
 *   fallback: "manual", reason }. 503 (not 200) so monitoring sees the
 *   feature is off; the `fallback` field is the client signal.
 * - Per-IP rate limit (5/hour + 15/day): 429 { fallback: "manual", … }
 * - Daily spend cap reached: 429 { fallback: "manual",
 *   reason: "daily AI budget reached" } — provider is never called.
 * - Provider/validation failure: 502 { fallback: "manual", … }
 *
 * Success: 200 { lines, inferredByLineId, warnings, demo, source }
 * where `demo: true` means the zero-key heuristic parser produced the
 * lines and the UI must label them as such.
 */

import { NextResponse } from "next/server";

import {
  IntakeProviderError,
  buildWorkloadLines,
  currentIntakeMode,
  estimateIntakeCostUsd,
  extractWorkload,
} from "@/lib/llm/provider";
import { getClientIp, jsonError, logEvent, readJsonBody, validationError } from "@/lib/server/http";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { getSpendLedger } from "@/lib/server/spend-ledger";
import { intakeRequestSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const INTAKE_RULES = [
  { name: "intake-hour", limit: 5, windowSeconds: 60 * 60 },
  { name: "intake-day", limit: 15, windowSeconds: 24 * 60 * 60 },
] as const;

export async function POST(request: Request) {
  const body = await readJsonBody(request);
  const parsed = intakeRequestSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const { text } = parsed.data;

  const mode = currentIntakeMode();
  if (mode === "disabled") {
    return jsonError(503, "AI_DISABLED", "AI intake is disabled.", {
      fallback: "manual",
      reason: "AI intake is switched off — use the manual form.",
    });
  }

  const ip = getClientIp(request);
  const rate = await checkRateLimit(`intake:${ip}`, INTAKE_RULES);
  if (!rate.allowed) {
    logEvent("warn", "intake_rate_limited", { blockedBy: rate.blockedBy });
    return jsonError(429, "RATE_LIMITED", "Too many intake requests from this IP.", {
      fallback: "manual",
      reason: "Intake rate limit reached — use the manual form or try again later.",
      retryAfterSeconds: rate.retryAfterSeconds,
    });
  }

  // Demo mode has no provider cost, so no spend reservation.
  const ledger = getSpendLedger();
  let reservation = null;
  if (mode === "llm") {
    const reserve = await ledger.reserve(estimateIntakeCostUsd(text));
    if (!reserve.ok) {
      logEvent("warn", "intake_spend_cap_reached", {
        spentUsd: Number(reserve.spentUsd.toFixed(4)),
        capUsd: reserve.capUsd,
      });
      return jsonError(429, "SPEND_CAP_REACHED", "Daily AI budget reached.", {
        fallback: "manual",
        reason: "daily AI budget reached",
      });
    }
    reservation = reserve.reservation;
  }

  try {
    const extracted = await extractWorkload(text);
    if (reservation) await ledger.settle(reservation, extracted.actualCostUsd);
    const built = buildWorkloadLines(extracted.output);
    logEvent("info", "intake_succeeded", {
      mode,
      demo: extracted.demo,
      lineCount: built.lines.length,
      textChars: text.length,
    });
    return NextResponse.json({
      lines: built.lines,
      inferredByLineId: built.inferredByLineId,
      warnings: built.warnings,
      demo: extracted.demo,
      source: extracted.demo ? "demo" : "llm",
    });
  } catch (error) {
    if (reservation) await ledger.settle(reservation, 0);
    const code = error instanceof IntakeProviderError ? error.code : "INTAKE_FAILED";
    logEvent("error", "intake_failed", {
      code,
      message: error instanceof Error ? error.message.slice(0, 200) : "unknown",
    });
    return jsonError(502, code, "AI intake failed.", {
      fallback: "manual",
      reason: "AI intake could not parse that — use the manual form.",
    });
  }
}
