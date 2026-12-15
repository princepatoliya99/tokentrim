/**
 * Shared domain types.
 *
 * Phase 0 defined the workload vocabulary (task types, quality
 * requirements, tiers). The engine result types at the bottom were added
 * with the cost engine (Phase 2). `ModelInfo` itself lives in
 * `@/lib/data/models` (the data registry); it is imported type-only here,
 * so there is no runtime circular dependency.
 */

import type { ModelInfo } from "@/lib/data/models";

export const TASK_TYPES = [
  "chat",
  "classification-extraction",
  "summarisation",
  "code-generation",
  "rag-qa",
  "agentic-multi-step",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_REQUIREMENTS = [
  "must-stay-frontier",
  "good-enough",
  "cheapest-that-works",
] as const;
export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

/** T1 frontier · T2 strong · T3 efficient · T4 lightweight (per task type). */
export const QUALITY_TIERS = ["T1", "T2", "T3", "T4"] as const;
export type QualityTier = (typeof QUALITY_TIERS)[number];

export interface WorkloadLineInput {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: QualityRequirement;
  /** 0–100: share of input that is a repeated prefix (caching math). */
  prefixPercent: number;
  /** 0–100: share of requests that can wait 24h (batch math). */
  batchablePercent: number;
}

/* ------------------------------------------------------------------ */
/* Cost-engine types (src/lib/engine)                                  */
/* ------------------------------------------------------------------ */

/**
 * Optimisation levers, applied in this order per line:
 * downgrade XOR routing → caching → batch → committed.
 */
export const LEVER_IDS = ["downgrade", "routing", "caching", "batch", "committed"] as const;
export type LeverId = (typeof LEVER_IDS)[number];

/**
 * One lever's marginal effect within a line. `beforeMonthly` /
 * `afterMonthly` are the line's monthly cost immediately before / after
 * this lever in the waterfall, so for applied levers
 * `savingMonthly === beforeMonthly - afterMonthly`, and the applied
 * savings sum exactly to `currentMonthly - optimisedMonthly`.
 * A lever that was considered but not chosen (e.g. the loser of
 * downgrade-vs-routing) has `applied: false` and `savingMonthly: 0`.
 */
export interface LeverTrace {
  lever: LeverId;
  beforeMonthly: number;
  afterMonthly: number;
  savingMonthly: number;
  /** Model the lever acts on (target model for downgrade/routing). */
  modelId: string | null;
  modelLabel: string | null;
  reason: string;
  applied: boolean;
}

/** One of the cheapest tier-qualifying alternatives for a line. */
export interface ModelOption {
  model: ModelInfo;
  /** Estimated monthly cost: baseline + caching/batch partition, no routing/committed. */
  estimatedMonthly: number;
  /** The model's quality tier for this line's task type. */
  tier: QualityTier;
  tradeoff: string;
  /** Source backing the tier assignment (`model.tierSourceUrl`). */
  whyTierUrl: string;
}

/** A traffic segment after the downgrade/routing step. */
export interface LineSegment {
  model: ModelInfo;
  /** Share of the line's requests, 0–100. Segments sum to 100. */
  sharePercent: number;
  requestsPerMonth: number;
  /** Segment monthly cost immediately after downgrade/routing. */
  monthlyAfterStep1: number;
}

export interface LineResult {
  line: WorkloadLineInput;
  currentModel: ModelInfo;
  currentMonthly: number;
  /**
   * Primary recommended model: the downgrade target, or the small model
   * easy traffic routes to, or the current model when neither helps.
   */
  recommendedModel: ModelInfo;
  /** Human-readable recommendation, e.g. "X (60% easy) + Y (40% hard)". */
  recommendedLabel: string;
  /** Monthly cost after every lever, including committed capacity. */
  optimisedMonthly: number;
  /** Monthly cost after self-serve levers only (before committed). */
  selfServeMonthly: number;
  /** currentMonthly - optimisedMonthly (includes committed). */
  savingMonthly: number;
  /** 0–100; 0 when currentMonthly is 0. */
  savingPercent: number;
  annualSaving: number;
  levers: LeverTrace[];
  topOptions: ModelOption[];
  warnings: string[];
  reason: string;
  /** Traffic segments after step 1 (1 for downgrade/stay, 2 for routing). */
  segments: LineSegment[];
  /** Easy-traffic share used when routing was applied, else null. */
  routingEasySharePercent: number | null;
}

export type SavingBand = "qualified" | "mid" | "efficient";

export interface ReportResult {
  lines: LineResult[];
  currentMonthly: number;
  optimisedMonthly: number;
  selfServeMonthly: number;
  savingMonthly: number;
  annualSaving: number;
  savingPercent: number;
  leverTotals: Record<LeverId, number>;
  band: SavingBand;
  warnings: string[];
}

export interface EngineOptions {
  /** Model catalogue to price against. Defaults to `MODELS`. */
  catalogue?: readonly ModelInfo[];
  /** What-if override: easy-traffic share for routing, 0–100. */
  routingEasyShareOverride?: number;
  /** What-if override: batchable share for every line, 0–100. */
  batchableOverride?: number;
  /** What-if override: repeated-prefix share for every line, 0–100. */
  prefixOverride?: number;
  /** Committed-capacity discount as a fraction. Default 0.2 (20%). */
  committedDiscount?: number;
}
