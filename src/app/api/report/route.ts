/**
 * POST /api/report — validate lines, recompute the report server-side
 * with the deterministic engine (client numbers are never trusted),
 * persist under a nanoid(12) id, return { id, result, createdAt, shareData }.
 * Rate limit: 20/hour/IP (429 with retryAfterSeconds).
 * `shareData` is the stateless fallback for in-memory demo mode:
 * share links should be /r/[id]?d=<shareData> (see report-token.ts).
 */

import { nanoid } from "nanoid";
import { NextResponse } from "next/server";

import { getModel } from "@/lib/data/models";
import { calculateReport } from "@/lib/engine";
import {
  getClientIp,
  jsonError,
  logEvent,
  readJsonBody,
  validationError,
} from "@/lib/server/http";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { encodeShareData } from "@/lib/server/report-token";
import { recordEvent, saveReport } from "@/lib/server/store";
import { reportRequestSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await readJsonBody(request);
  const parsed = reportRequestSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const { lines, options, source } = parsed.data;

  const rate = await checkRateLimit(`report:${getClientIp(request)}`, [
    { name: "report-hour", limit: 20, windowSeconds: 60 * 60 },
  ]);
  if (!rate.allowed) {
    return jsonError(429, "RATE_LIMITED", "Too many reports from this IP this hour.", {
      retryAfterSeconds: rate.retryAfterSeconds,
    });
  }

  const unknownModel = lines.find((line) => !getModel(line.modelId));
  if (unknownModel) {
    return jsonError(400, "UNKNOWN_MODEL", `Unknown modelId: ${unknownModel.modelId}`, {
      issues: [{ path: "lines.modelId", message: "modelId is not in the catalogue" }],
    });
  }

  try {
    const result = calculateReport(lines, options ?? {});
    const stored = await saveReport(lines, result, nanoid(12));
    logEvent("info", "report_created", {
      lineCount: lines.length,
      band: result.band,
      source: source ?? "manual",
    });
    void recordEvent("report_created", { band: result.band, source: source ?? "manual" });
    return NextResponse.json(
      {
        id: stored.id,
        result: stored.result,
        createdAt: stored.createdAt,
        shareData: encodeShareData(lines),
      },
      { status: 201 },
    );
  } catch (error) {
    logEvent("error", "report_create_failed", {
      message: error instanceof Error ? error.message.slice(0, 200) : "unknown",
    });
    return jsonError(500, "REPORT_CREATE_FAILED", "Could not create the report.");
  }
}
