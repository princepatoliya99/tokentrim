/**
 * Shared HTTP helpers for API route handlers: client-IP extraction,
 * uniform JSON error shape `{ error, code }`, safe JSON body parsing,
 * and structured logging that never includes PII (no emails, no intake
 * text, no IPs beyond what rate limiting needs internally).
 */

import { NextResponse } from "next/server";
import type { z } from "zod";

/** First hop of x-forwarded-for (set by Vercel/most proxies), else x-real-ip. */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp && realIp.length > 0 ? realIp : "unknown";
}

export interface ApiErrorBody {
  error: string;
  code: string;
  [key: string]: unknown;
}

export function jsonError(
  status: number,
  code: string,
  error: string,
  extra: Record<string, unknown> = {},
): NextResponse<ApiErrorBody> {
  return NextResponse.json({ error, code, ...extra }, { status });
}

/** Parse a JSON body; returns null for empty/invalid JSON (never throws). */
export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    const text = await request.text();
    if (!text.trim()) return null;
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/** 400 response from a failed Zod parse, with the first few issue paths. */
export function validationError(error: z.ZodError): NextResponse<ApiErrorBody> {
  const issues = error.issues.slice(0, 5).map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
  return jsonError(400, "VALIDATION_ERROR", "Request body failed validation.", { issues });
}

/**
 * Structured single-line JSON log. Callers must pass only non-PII fields
 * (event names, counts, modes, status codes) — never emails or user text.
 */
export function logEvent(
  level: "info" | "warn" | "error",
  event: string,
  fields: Record<string, string | number | boolean | null> = {},
): void {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    ...fields,
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

/** Public origin for links in emails: configured site URL wins over request origin. */
export function siteOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  return new URL(request.url).origin;
}
