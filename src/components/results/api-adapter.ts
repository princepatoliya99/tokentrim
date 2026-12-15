import { createReport, submitLead, submitNotify, trackEvent } from "@/lib/api/client";
import type { LeadType, SpendBand } from "@/lib/validation";
import type { WorkloadLineInput } from "@/lib/types";

/**
 * Thin adapter over the API client contract
 * (`@/lib/api/client`: createReport / submitLead / submitNotify / trackEvent).
 *
 * The results UI only depends on the payload shapes below; return values are
 * normalised here so a `{ id }` vs `{ reportId }` vs bare-string response
 * never leaks into components.
 */

export interface LeadPayload {
  email: string;
  company?: string;
  role?: string;
  spendBand?: SpendBand;
  leadType: LeadType;
  reportId: string | null;
  /** Honeypot — always sent empty by humans. */
  website: string;
}

export interface NotifyPayload {
  email: string;
  reportId: string | null;
  /** Honeypot — always sent empty by humans. */
  website: string;
}

type CreateReportFn = (lines: WorkloadLineInput[]) => Promise<unknown>;
type SubmitLeadFn = (payload: LeadPayload) => Promise<unknown>;
type SubmitNotifyFn = (payload: NotifyPayload) => Promise<unknown>;
type TrackEventFn = (event: string) => unknown;

function extractReportId(value: unknown): string | null {
  if (typeof value === "string" && value.length > 0) return value;
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    for (const key of ["id", "reportId"]) {
      const candidate = record[key];
      if (typeof candidate === "string" && candidate.length > 0) return candidate;
    }
    const url = record["url"];
    if (typeof url === "string") {
      const match = url.match(/\/r\/([^/?#]+)/);
      if (match?.[1]) return decodeURIComponent(match[1]);
    }
  }
  return null;
}

/** Create a shareable report; resolves to its id. Throws on failure. */
export async function createShareableReport(lines: WorkloadLineInput[]): Promise<string> {
  const response = await (createReport as unknown as CreateReportFn)(lines);
  const id = extractReportId(response);
  if (!id) throw new Error("The server did not return a report link.");
  return id;
}

/** The client reports { ok: false, error } instead of throwing; surface it. */
function assertOk(response: unknown): void {
  if (response && typeof response === "object") {
    const record = response as Record<string, unknown>;
    if (record["ok"] === false) {
      throw new Error(typeof record["error"] === "string" ? record["error"] : "Submission failed.");
    }
  }
}

export async function sendLead(payload: LeadPayload): Promise<void> {
  assertOk(await (submitLead as unknown as SubmitLeadFn)(payload));
}

export async function sendNotify(payload: NotifyPayload): Promise<void> {
  assertOk(await (submitNotify as unknown as SubmitNotifyFn)(payload));
}

/** Fire-and-forget analytics; never blocks or breaks the UI. */
export function track(event: string): void {
  try {
    void (trackEvent as unknown as TrackEventFn)(event);
  } catch {
    /* analytics must never break a report */
  }
}
