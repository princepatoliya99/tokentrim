/**
 * POST /api/notify — price-drop signup. Same honeypot / rate-limit /
 * email-failure contract as /api/lead.
 */

import { NextResponse } from "next/server";

import { sendNotifyEmail } from "@/lib/server/email";
import { getClientIp, jsonError, logEvent, readJsonBody, validationError } from "@/lib/server/http";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { recordEvent, saveNotify } from "@/lib/server/store";
import { notifySchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (
    typeof body === "object" &&
    body !== null &&
    typeof (body as Record<string, unknown>).website === "string" &&
    ((body as Record<string, unknown>).website as string).trim().length > 0
  ) {
    logEvent("info", "notify_honeypot_dropped", {});
    return NextResponse.json({ ok: true });
  }

  const parsed = notifySchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const notify = parsed.data;

  const rate = await checkRateLimit(`notify:${getClientIp(request)}`, [
    { name: "notify-day", limit: 5, windowSeconds: 24 * 60 * 60 },
  ]);
  if (!rate.allowed) {
    return jsonError(429, "RATE_LIMITED", "Too many submissions from this IP today.", {
      retryAfterSeconds: rate.retryAfterSeconds,
    });
  }

  try {
    await saveNotify(notify);
  } catch (error) {
    logEvent("error", "notify_save_failed", {
      message: error instanceof Error ? error.message.slice(0, 200) : "unknown",
    });
    return jsonError(500, "NOTIFY_SAVE_FAILED", "Could not save your signup. Please retry.");
  }

  const email = await sendNotifyEmail(notify.email);
  logEvent("info", "notify_saved", {
    modelCount: notify.modelIds?.length ?? 0,
    emailSent: email.sent,
  });
  void recordEvent("notify_submitted", { modelCount: notify.modelIds?.length ?? 0 });

  return NextResponse.json({
    ok: true,
    ...(email.warning ? { warning: email.warning } : {}),
  });
}
