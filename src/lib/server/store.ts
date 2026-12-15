/**
 * Persistence for reports, leads, notify signups and analytics events.
 *
 * Two backends behind one contract:
 * - Supabase when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set
 *   (service role bypasses RLS; schema in supabase/migrations/).
 * - In-memory Maps on globalThis otherwise ("demo mode") so the whole
 *   app works end-to-end with zero keys. Demo data is per-instance and
 *   lost on redeploy — the health endpoint reports which mode is live.
 *
 * Privacy invariant: a public report NEVER contains lead PII. Reports
 * and leads live in separate tables/maps, and `getPublicReport` only
 * ever reads the reports side.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { nanoid } from "nanoid";

import { env } from "@/lib/env";
import type { ReportResult, WorkloadLineInput } from "@/lib/types";
import type { Lead, Notify } from "@/lib/validation";
import { logEvent } from "./http";

export interface StoredReport {
  id: string;
  createdAt: string;
  lines: WorkloadLineInput[];
  result: ReportResult;
}

export type LeadPayload = Lead & { qualified: boolean };
export type NotifyPayload = Notify;
export type EventProps = Record<string, string | number | boolean | null>;

export type StorageMode = "supabase" | "memory";

export function storageMode(): StorageMode {
  return env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY ? "supabase" : "memory";
}

/* ------------------------------------------------------------------ */
/* In-memory backend (demo mode)                                       */
/* ------------------------------------------------------------------ */

interface MemoryStore {
  reports: Map<string, StoredReport>;
  leads: (LeadPayload & { createdAt: string })[];
  notifySignups: (NotifyPayload & { createdAt: string })[];
  events: { name: string; props: EventProps; createdAt: string }[];
}

interface StoreGlobals {
  __tokentrimMemoryStore?: MemoryStore;
  __tokentrimSupabase?: SupabaseClient;
}

function memoryStore(): MemoryStore {
  const globals = globalThis as StoreGlobals;
  globals.__tokentrimMemoryStore ??= {
    reports: new Map(),
    leads: [],
    notifySignups: [],
    events: [],
  };
  return globals.__tokentrimMemoryStore;
}

function supabase(): SupabaseClient {
  const globals = globalThis as StoreGlobals;
  if (!globals.__tokentrimSupabase) {
    globals.__tokentrimSupabase = createClient(
      env.SUPABASE_URL as string,
      env.SUPABASE_SERVICE_ROLE_KEY as string,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
  }
  return globals.__tokentrimSupabase;
}

/* ------------------------------------------------------------------ */
/* Contract                                                            */
/* ------------------------------------------------------------------ */

/** `id` is generated (nanoid, 12 chars) when the caller does not supply one. */
export async function saveReport(
  lines: WorkloadLineInput[],
  result: ReportResult,
  suppliedId?: string,
): Promise<StoredReport> {
  const id = suppliedId ?? nanoid(12);
  const report: StoredReport = {
    id,
    createdAt: new Date().toISOString(),
    lines,
    result,
  };

  if (storageMode() === "memory") {
    memoryStore().reports.set(id, report);
    return report;
  }

  const { data, error } = await supabase()
    .from("reports")
    .insert({
      id,
      lines,
      result,
      saving_monthly: result.savingMonthly,
    })
    .select("id, created_at, lines, result")
    .single();
  if (error) throw new Error(`saveReport failed: ${error.message}`);
  return {
    id: data.id as string,
    createdAt: data.created_at as string,
    lines: data.lines as WorkloadLineInput[],
    result: data.result as ReportResult,
  };
}

/** Public read: report content only, never lead PII. Null when absent. */
export async function getPublicReport(id: string): Promise<StoredReport | null> {
  if (storageMode() === "memory") {
    return memoryStore().reports.get(id) ?? null;
  }

  const { data, error } = await supabase()
    .from("reports")
    .select("id, created_at, lines, result")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    logEvent("error", "get_public_report_failed", { message: error.message.slice(0, 200) });
    return null;
  }
  if (!data) return null;
  return {
    id: data.id as string,
    createdAt: data.created_at as string,
    lines: data.lines as WorkloadLineInput[],
    result: data.result as ReportResult,
  };
}

export async function saveLead(payload: LeadPayload): Promise<void> {
  if (storageMode() === "memory") {
    memoryStore().leads.push({ ...payload, createdAt: new Date().toISOString() });
    return;
  }
  const { error } = await supabase()
    .from("leads")
    .insert({
      report_id: payload.reportId ?? null,
      email: payload.email,
      company: payload.company ?? null,
      role: payload.role ?? null,
      spend_band: payload.spendBand ?? null,
      lead_type: payload.leadType ?? null,
      qualified: payload.qualified,
    });
  if (error) throw new Error(`saveLead failed: ${error.message}`);
}

export async function saveNotify(payload: NotifyPayload): Promise<void> {
  if (storageMode() === "memory") {
    memoryStore().notifySignups.push({ ...payload, createdAt: new Date().toISOString() });
    return;
  }
  const { error } = await supabase()
    .from("notify_signups")
    .insert({
      report_id: payload.reportId ?? null,
      email: payload.email,
      model_ids: payload.modelIds ?? [],
    });
  if (error) throw new Error(`saveNotify failed: ${error.message}`);
}

/**
 * Fire-and-forget analytics sink. Never throws into a user request:
 * failures are logged and swallowed.
 */
export async function recordEvent(name: string, props: EventProps = {}): Promise<void> {
  try {
    if (storageMode() === "memory") {
      memoryStore().events.push({ name, props, createdAt: new Date().toISOString() });
      return;
    }
    const { error } = await supabase().from("events").insert({ name, props });
    if (error) throw new Error(error.message);
  } catch (error) {
    logEvent("warn", "record_event_failed", {
      name,
      message: error instanceof Error ? error.message.slice(0, 200) : "unknown",
    });
  }
}
