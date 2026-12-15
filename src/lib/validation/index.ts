/**
 * Shared Zod schemas for every TokenTrim input boundary: manual workload
 * lines, report requests, plain-English intake (request + LLM output),
 * and lead/notify capture.
 *
 * These schemas are the single source of truth — API routes validate
 * server-side with them, client forms reuse them for inline errors.
 * Ranges are enforced by rejection, never by silent clamping: clamping
 * would fabricate user data.
 */

import { z } from "zod";

import { QUALITY_REQUIREMENTS, QUALITY_TIERS, TASK_TYPES } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Vocabulary                                                          */
/* ------------------------------------------------------------------ */

export const taskTypeSchema = z.enum(TASK_TYPES);
export const qualityRequirementSchema = z.enum(QUALITY_REQUIREMENTS);
export const qualityTierSchema = z.enum(QUALITY_TIERS);

/** Monthly LLM spend bands for the lead form (SRS FR-038). */
export const SPEND_BANDS = ["lt_500", "500_5k", "5k_50k", "gt_50k", "prefer_not_say"] as const;
export const spendBandSchema = z.enum(SPEND_BANDS);
export type SpendBand = (typeof SPEND_BANDS)[number];

/** Why a lead was captured (SRS §6.2 lead types). */
export const LEAD_TYPES = ["save_report", "price_drop", "meterline_call"] as const;
export const leadTypeSchema = z.enum(LEAD_TYPES);
export type LeadType = (typeof LEAD_TYPES)[number];

/* ------------------------------------------------------------------ */
/* Numeric field schemas (shared ranges)                               */
/* ------------------------------------------------------------------ */

/** 0 .. 1e9 requests/month. Zero is allowed (engine warns, saves $0). */
export const requestsPerMonthSchema = z.number().finite().min(0).max(1_000_000_000);

/** 0 .. 2e6 average tokens per request. */
export const avgTokensSchema = z.number().finite().min(0).max(2_000_000);

/** 0 .. 100 percent. */
export const percentSchema = z.number().finite().min(0).max(100);

const idSchema = z.string().trim().min(1).max(200);
const labelSchema = z.string().trim().min(1).max(120);
const modelIdSchema = z.string().trim().min(1).max(200);

/* ------------------------------------------------------------------ */
/* Workload lines + report request                                     */
/* ------------------------------------------------------------------ */

/** One workload line as entered in the manual form / confirmed review. */
export const workloadLineSchema = z.object({
  id: idSchema,
  label: labelSchema,
  modelId: modelIdSchema,
  requestsPerMonth: requestsPerMonthSchema,
  avgInputTokens: avgTokensSchema,
  avgOutputTokens: avgTokensSchema,
  taskType: taskTypeSchema,
  quality: qualityRequirementSchema,
  prefixPercent: percentSchema,
  batchablePercent: percentSchema,
});
export type WorkloadLine = z.infer<typeof workloadLineSchema>;

/** Optional what-if overrides carried with a report request. */
export const engineOptionsSchema = z.object({
  routingEasyShareOverride: percentSchema.optional(),
  batchableOverride: percentSchema.optional(),
  prefixOverride: percentSchema.optional(),
  committedDiscount: z.number().finite().min(0).max(1).optional(),
});

/** POST /api/report body: 1–10 lines, server recomputes everything. */
export const reportRequestSchema = z.object({
  lines: z.array(workloadLineSchema).min(1).max(10),
  source: z.enum(["manual", "llm_assisted"]).optional(),
  options: engineOptionsSchema.optional(),
});
export type ReportRequest = z.infer<typeof reportRequestSchema>;

/* ------------------------------------------------------------------ */
/* Plain-English intake                                                */
/* ------------------------------------------------------------------ */

/** POST /api/intake body. 1,500 chars max (docs/DECISIONS.md D-2). */
export const intakeRequestSchema = z.object({
  text: z.string().trim().min(1).max(1500),
});
export type IntakeRequest = z.infer<typeof intakeRequestSchema>;

/**
 * Field names the LLM may list in `inferredFields` — every field of an
 * intake line. Kept as a closed enum so a hallucinated field name fails
 * validation instead of silently reaching the review UI.
 */
export const INTAKE_LINE_FIELDS = [
  "label",
  "modelName",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "quality",
  "prefixPercent",
  "batchablePercent",
] as const;
export const inferredFieldSchema = z.enum(INTAKE_LINE_FIELDS);
export type InferredField = (typeof INTAKE_LINE_FIELDS)[number];

/**
 * One line of LLM extraction output.
 *
 * `modelName` is the model exactly as the user named it ("GPT-4-class",
 * "Claude Sonnet", …) or null when unnamed; `modelId` is a catalogue ID
 * only when the LLM is confident, else null. The server fuzzy-maps
 * `modelName` to a catalogue suggestion (marked inferred, never
 * auto-confirmed — see `mapModelName` in `./intake`).
 *
 * `inferredFields` lists every field the user did not explicitly state,
 * so the review UI can badge guessed values (FR-014).
 */
export const intakeLineSchema = z.object({
  label: labelSchema,
  modelName: z.string().trim().min(1).max(120).nullable(),
  modelId: modelIdSchema.nullable(),
  requestsPerMonth: requestsPerMonthSchema,
  avgInputTokens: avgTokensSchema,
  avgOutputTokens: avgTokensSchema,
  taskType: taskTypeSchema,
  quality: qualityRequirementSchema,
  prefixPercent: percentSchema,
  batchablePercent: percentSchema,
  inferredFields: z.array(inferredFieldSchema).max(INTAKE_LINE_FIELDS.length),
});
export type IntakeLine = z.infer<typeof intakeLineSchema>;

/** Full LLM extraction output: 1–10 lines plus human-readable warnings. */
export const intakeOutputSchema = z.object({
  lines: z.array(intakeLineSchema).min(1).max(10),
  warnings: z.array(z.string().trim().max(300)).max(10).default([]),
});
export type IntakeOutput = z.infer<typeof intakeOutputSchema>;

/* ------------------------------------------------------------------ */
/* Lead + notify capture                                               */
/* ------------------------------------------------------------------ */

const emailSchema = z.email().max(254);

/**
 * Honeypot: a hidden form field humans never fill. It must arrive empty
 * (or absent); a filled honeypot fails validation so the route can drop
 * the submission as bot traffic.
 */
const honeypotSchema = z.string().max(0, "honeypot must be empty").optional().default("");

/** POST /api/lead body. Email required; the rest is optional context. */
export const leadSchema = z.object({
  email: emailSchema,
  company: z.string().trim().min(1).max(120).optional(),
  role: z.string().trim().min(1).max(120).optional(),
  spendBand: spendBandSchema.optional(),
  leadType: leadTypeSchema.optional(),
  /** Report the lead is attached to; price-drop leads may omit it. */
  reportId: idSchema.nullable().optional(),
  website: honeypotSchema,
});
export type Lead = z.infer<typeof leadSchema>;

/** Price-drop / "notify me" signup (honest-state email capture). */
export const notifySchema = z.object({
  email: emailSchema,
  reportId: idSchema.nullable().optional(),
  /** Model IDs the user wants price-drop alerts for. */
  modelIds: z.array(modelIdSchema).max(50).optional(),
  website: honeypotSchema,
});
export type Notify = z.infer<typeof notifySchema>;
