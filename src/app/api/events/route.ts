/**
 * POST /api/events — first-party analytics sink. Event names are a
 * closed enum (src/lib/analytics.ts); props are flattened and capped
 * server-side so no PII or junk payloads reach storage.
 */

import { NextResponse } from "next/server";
import { z } from "zod";

import { EVENT_NAMES } from "@/lib/analytics";
import { getClientIp, jsonError, readJsonBody, validationError } from "@/lib/server/http";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { recordEvent, type EventProps } from "@/lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const eventSchema = z.object({
  name: z.enum(EVENT_NAMES),
  props: z
    .record(z.string().max(64), z.union([z.string().max(500), z.number(), z.boolean(), z.null()]))
    .optional()
    .default({}),
});

function sanitiseProps(props: Record<string, string | number | boolean | null>): EventProps {
  const clean: EventProps = {};
  for (const [key, value] of Object.entries(props).slice(0, 20)) {
    clean[key] = typeof value === "string" ? value.slice(0, 200) : value;
  }
  return clean;
}

export async function POST(request: Request) {
  const body = await readJsonBody(request);
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const rate = await checkRateLimit(`events:${getClientIp(request)}`, [
    { name: "events-hour", limit: 300, windowSeconds: 60 * 60 },
  ]);
  if (!rate.allowed) {
    return jsonError(429, "RATE_LIMITED", "Too many events.", {
      retryAfterSeconds: rate.retryAfterSeconds,
    });
  }

  await recordEvent(parsed.data.name, sanitiseProps(parsed.data.props));
  return NextResponse.json({ ok: true });
}
