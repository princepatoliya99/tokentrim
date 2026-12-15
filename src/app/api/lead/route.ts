/**
 * POST /api/lead — email capture attached (optionally) to a report.
 *
 * - Honeypot (`website`) filled → silently 200 { ok: true }, dropped.
 *   Bots get no signal; nothing is stored or emailed.
 * - Rate limit 5/day/IP.
 * - `qualified` is computed server-side from the stored report
 *   (saving > $1,000/mo, engine threshold) — never trusted from client.
 * - Resend email with the report link when configured; email failure
 *   still returns ok with a `warning` field (the lead is saved).
 *   Report page path convention: /r/[id].
 */

import { NextResponse } from "next/server";

import { QUALIFIED_SAVING_THRESHOLD } from "@/lib/engine";
import { sendReportEmail } from "@/lib/server/email";
import {
  getClientIp,
  jsonError,
  logEvent,
  readJsonBody,
  siteOrigin,
  validationError,
} from "@/lib/server/http";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { getPublicReport, recordEvent, saveLead } from "@/lib/server/store";
import { leadSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function honeypotFilled(body: unknown): boolean {
  if (typeof body !== "object" || body === null) return false;
  const website = (body as Record<string, unknown>).website;
  return typeof website === "string" && website.trim().length > 0;
}

export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (honeypotFilled(body)) {
    logEvent("info", "lead_honeypot_dropped", {});
    return NextResponse.json({ ok: true });
  }

  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const lead = parsed.data;

  const rate = await checkRateLimit(`lead:${getClientIp(request)}`, [
    { name: "lead-day", limit: 5, windowSeconds: 24 * 60 * 60 },
  ]);
  if (!rate.allowed) {
    return jsonError(429, "RATE_LIMITED", "Too many submissions from this IP today.", {
      retryAfterSeconds: rate.retryAfterSeconds,
    });
  }

  let qualified = false;
  let reportUrl: string | null = null;
  if (lead.reportId) {
    const report = await getPublicReport(lead.reportId);
    if (report) {
      qualified = report.result.savingMonthly > QUALIFIED_SAVING_THRESHOLD;
      reportUrl = `${siteOrigin(request)}/r/${report.id}`;
    }
  }

  try {
    await saveLead({ ...lead, qualified });
  } catch (error) {
    logEvent("error", "lead_save_failed", {
      message: error instanceof Error ? error.message.slice(0, 200) : "unknown",
    });
    return jsonError(500, "LEAD_SAVE_FAILED", "Could not save your details. Please retry.");
  }

  const email = await sendReportEmail(lead.email, reportUrl);
  logEvent("info", "lead_saved", {
    qualified,
    leadType: lead.leadType ?? "save_report",
    emailSent: email.sent,
  });
  void recordEvent("lead_submitted", { qualified, leadType: lead.leadType ?? "save_report" });

  return NextResponse.json({
    ok: true,
    qualified,
    ...(email.warning ? { warning: email.warning } : {}),
  });
}
