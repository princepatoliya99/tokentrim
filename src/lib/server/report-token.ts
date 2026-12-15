/**
 * Stateless share fallback for demo mode.
 *
 * With zero env vars the report store is in-memory, so a shared
 * /r/[id] link can 404 when Vercel routes it to a different
 * serverless instance. Mitigation: POST /api/report also returns
 * `shareData` — the workload lines base64url-encoded. Clients should
 * build share links as /r/[id]?d=<shareData>; GET /api/r/[id]
 * and /api/og/[id] accept `?d=` and recompute the report with the
 * deterministic engine when the id is not in the store. Same lines =>
 * same numbers, no database needed. With Supabase configured the id
 * lookup hits first and `d` is just a backup.
 */

import { calculateReport } from "@/lib/engine";
import type { WorkloadLineInput } from "@/lib/types";
import { reportRequestSchema } from "@/lib/validation";
import type { StoredReport } from "./store";

export function encodeShareData(lines: WorkloadLineInput[]): string {
  return Buffer.from(JSON.stringify({ lines }), "utf8").toString("base64url");
}

/** Decode + validate share data; null on anything malformed. */
export function decodeShareData(data: string | null | undefined): WorkloadLineInput[] | null {
  if (!data || data.length > 20_000) return null;
  try {
    const json = Buffer.from(data, "base64url").toString("utf8");
    const parsed = reportRequestSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data.lines : null;
  } catch {
    return null;
  }
}

/** Rebuild a StoredReport-shaped object from share data (engine recompute). */
export function reportFromShareData(
  id: string,
  data: string | null | undefined,
): StoredReport | null {
  const lines = decodeShareData(data);
  if (!lines) return null;
  try {
    return { id, createdAt: new Date().toISOString(), lines, result: calculateReport(lines) };
  } catch {
    return null;
  }
}
