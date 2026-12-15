/**
 * TokenTrim cost engine — pure, deterministic, framework-free TypeScript.
 * No I/O, no env, no randomness, no clock. Same inputs ⇒ same outputs.
 *
 * Lever waterfall per workload line (docs/DECISIONS.md D-3):
 *
 *   0. Baseline on the current model.
 *   1. Downgrade XOR routing (mutually exclusive — both are priced, the
 *      larger saving wins, the loser is traced with `applied: false`):
 *        1a. Downgrade: cheapest model (for this line's token mix) whose
 *            tier for the task meets the minimum tier for the requested
 *            quality.
 *        1b. Routing: `easyShare%` of requests go to the cheapest small
 *            (T3/T4) model that clears the easy-subtask tier bar; the
 *            rest stay on the current model.
 *      Neither lever may increase cost: if both price at or above the
 *      baseline, the line stays on the current model.
 *   2. Caching on the *resulting* segment(s) from step 1 (one segment
 *      for downgrade/stay, two for routing), using the resulting
 *      model's real cache write/read prices.
 *   3. Batch discount on the batchable share.
 *   4. Committed capacity: flat discount (default 20%) on what remains.
 *      `selfServeMonthly` is the cost before this lever, so the free
 *      report never depends on buying anything.
 *
 * Cache/batch partition (conservative, no double counting):
 * traffic is split into a real-time share `1 - batchable%` and a
 * batchable share `batchable%`. Caching savings are counted only on the
 * real-time share; the batch discount is counted only on the batchable
 * share of the segment's pre-cache cost. The two levers therefore act on
 * disjoint traffic and never stack on the same request, unless/until a
 * provider documents cache+batch stacking for a model. Formally, for a
 * segment costing `C` after step 1:
 *
 *   cacheSaving = (1 - batchShare) * fullCacheSaving
 *   afterCache  = C - cacheSaving
 *   batchSaving = batchDiscount * batchShare * C
 *   afterBatch  = afterCache - batchSaving
 *
 * Every lever's saving is the marginal difference between consecutive
 * waterfall stages, so applied lever savings telescope and sum exactly
 * to `currentMonthly - optimisedMonthly` (full float precision is kept
 * internally; rounding is a display concern only).
 */

import { MODELS, type ModelInfo } from "@/lib/data/models";
import type {
  EngineOptions,
  LeverId,
  LeverTrace,
  LineResult,
  LineSegment,
  ModelOption,
  QualityRequirement,
  QualityTier,
  ReportResult,
  SavingBand,
  TaskType,
  WorkloadLineInput,
} from "@/lib/types";

export type {
  EngineOptions,
  LeverId,
  LeverTrace,
  LineResult,
  LineSegment,
  ModelOption,
  ReportResult,
  SavingBand,
} from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

/** Share of cached-prefix tokens assumed to be cache writes (rest reads). */
export const CACHE_WRITE_SHARE = 0.05;

/** Default committed-capacity discount (20% below list). */
export const DEFAULT_COMMITTED_DISCOUNT = 0.2;

/** Saving bands (PRD §9): qualified > $1,000/mo, efficient < $50/mo. */
export const QUALIFIED_SAVING_THRESHOLD = 1000;
export const MID_SAVING_THRESHOLD = 50;

/**
 * Assumed share of requests that are "easy" subtasks routable to a small
 * model, per task type. A stated assumption, overridable per report via
 * `EngineOptions.routingEasyShareOverride` (what-if slider).
 */
export const ROUTING_EASY_SHARE: Record<TaskType, number> = {
  chat: 60,
  "classification-extraction": 80,
  summarisation: 50,
  "code-generation": 30,
  "rag-qa": 50,
  "agentic-multi-step": 20,
};

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "chat",
  "classification-extraction": "classification / extraction",
  summarisation: "summarisation",
  "code-generation": "code generation",
  "rag-qa": "RAG Q&A",
  "agentic-multi-step": "agentic multi-step work",
};

/** T1 is best (frontier), T4 is lightest. Lower rank = higher quality. */
export const TIER_RANK: Record<QualityTier, number> = {
  T1: 1,
  T2: 2,
  T3: 3,
  T4: 4,
};

/* ------------------------------------------------------------------ */
/* Small numeric guards                                                */
/* ------------------------------------------------------------------ */

const EPS = 1e-9;

function finiteOrZero(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function nonNegative(value: number): number {
  return Math.max(0, finiteOrZero(value));
}

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, finiteOrZero(value)));
}

function clampFraction(value: number): number {
  return Math.min(1, Math.max(0, finiteOrZero(value)));
}

function money(value: number): string {
  return `$${value.toFixed(2)}`;
}

function modelLabel(model: ModelInfo): string {
  return model.providerLabel ? `${model.name} (${model.providerLabel})` : model.name;
}

/* ------------------------------------------------------------------ */
/* Tiers                                                               */
/* ------------------------------------------------------------------ */

/**
 * Minimum quality tier a model must have for `task` to satisfy the
 * requested quality:
 *   must-stay-frontier → T1 for every task
 *   good-enough        → T2, except agentic-multi-step which stays T1
 *   cheapest-that-works→ T3, except code-generation and
 *                        agentic-multi-step which stay T2
 */
export function minTierFor(task: TaskType, quality: QualityRequirement): QualityTier {
  switch (quality) {
    case "must-stay-frontier":
      return "T1";
    case "good-enough":
      return task === "agentic-multi-step" ? "T1" : "T2";
    case "cheapest-that-works":
      return task === "code-generation" || task === "agentic-multi-step" ? "T2" : "T3";
  }
}

/**
 * Tier bar for the easy subtasks in routing: one tier below the line's
 * minimum, floored at T3 (small-model territory) so that even a
 * must-stay-frontier line can route its easy traffic to a T3/T4 model
 * while hard requests stay on the frontier model.
 */
function easyTierFor(minTier: QualityTier): QualityTier {
  const rank = Math.min(4, Math.max(3, TIER_RANK[minTier] + 1));
  return `T${rank}` as QualityTier;
}

function meetsTier(model: ModelInfo, task: TaskType, minTier: QualityTier): boolean {
  return TIER_RANK[model.tiers[task]] <= TIER_RANK[minTier];
}

/** Saving band for a total monthly saving (PRD §9 thresholds). */
export function qualityBand(totalSaving: number): SavingBand {
  const saving = finiteOrZero(totalSaving);
  if (saving > QUALIFIED_SAVING_THRESHOLD) return "qualified";
  if (saving >= MID_SAVING_THRESHOLD) return "mid";
  return "efficient";
}

/* ------------------------------------------------------------------ */
/* Baseline + cache/batch partition for a single model/segment         */
/* ------------------------------------------------------------------ */

export type LineVolumes = Pick<
  WorkloadLineInput,
  "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens"
>;

/**
 * List-price monthly cost of a line's volumes on one model:
 * requests × (inputTokens × inputPer1M + outputTokens × outputPer1M) / 1e6.
 */
export function baselineCost(line: LineVolumes, model: ModelInfo): number {
  const requests = nonNegative(line.requestsPerMonth);
  const inputTokens = nonNegative(line.avgInputTokens);
  const outputTokens = nonNegative(line.avgOutputTokens);
  const inputPrice = nonNegative(model.inputPer1M);
  const outputPrice = nonNegative(model.outputPer1M);
  return (requests * (inputTokens * inputPrice + outputTokens * outputPrice)) / 1_000_000;
}

interface PartitionResult {
  cacheSaving: number;
  batchSaving: number;
  /** Why caching saved nothing (empty when it saved something). */
  cacheBlockers: string[];
  /** Why batch saved nothing (empty when it saved something). */
  batchBlockers: string[];
}

/**
 * Caching + batch savings for one segment, under the disjoint-traffic
 * partition documented at the top of this file. `segmentCost` is the
 * segment's monthly cost after step 1 (`C`); `segmentRequests` is its
 * share of the line's requests.
 */
function cacheBatchPartition(args: {
  line: WorkloadLineInput;
  model: ModelInfo;
  segmentRequests: number;
  segmentCost: number;
  prefixPercent: number;
  batchablePercent: number;
}): PartitionResult {
  const { line, model, segmentRequests, segmentCost } = args;
  const prefixPercent = clampPercent(args.prefixPercent);
  const batchablePercent = clampPercent(args.batchablePercent);
  const batchShare = batchablePercent / 100;
  const realtimeShare = 1 - batchShare;

  const cacheBlockers: string[] = [];
  let fullCacheSaving = 0;
  const prefixTokens = (nonNegative(line.avgInputTokens) * prefixPercent) / 100;
  const inputPrice = nonNegative(model.inputPer1M);

  if (prefixPercent <= 0 || prefixTokens <= 0) {
    cacheBlockers.push(
      "no repeated prefix assumed (prefix share is 0%), so there is nothing to cache",
    );
  } else if (!model.supportsCache) {
    cacheBlockers.push(`${model.name} does not support prompt caching`);
  } else if (model.cacheReadPer1M === null) {
    cacheBlockers.push(
      `${model.name} has no published cache-read price, so caching is not counted`,
    );
  } else if (prefixTokens < nonNegative(model.minCacheTokens)) {
    cacheBlockers.push(
      `repeated prefix (${Math.round(prefixTokens)} tokens) is below ${model.name}'s minimum cacheable prefix (${model.minCacheTokens} tokens)`,
    );
  } else {
    // Blended prefix price: 5% of prefix tokens are cache writes
    // (first use / refresh), 95% are cache reads. Where a provider
    // publishes no separate write price, writes are billed at the
    // normal input price.
    const writePrice =
      model.cacheWritePer1M === null ? inputPrice : nonNegative(model.cacheWritePer1M);
    const readPrice = nonNegative(model.cacheReadPer1M);
    const effectivePrefixPrice =
      CACHE_WRITE_SHARE * writePrice + (1 - CACHE_WRITE_SHARE) * readPrice;
    if (effectivePrefixPrice >= inputPrice) {
      cacheBlockers.push(`caching on ${model.name} would not beat its normal input price`);
    } else {
      fullCacheSaving =
        (segmentRequests * prefixTokens * (inputPrice - effectivePrefixPrice)) / 1_000_000;
    }
  }

  // Conservative partition: caching counts on real-time traffic only.
  const cacheSaving = realtimeShare * fullCacheSaving;
  if (fullCacheSaving > 0 && cacheSaving <= EPS) {
    cacheBlockers.push(
      "all traffic is batchable, and caching is conservatively not stacked on batch traffic",
    );
  }

  const batchBlockers: string[] = [];
  let batchSaving = 0;
  if (batchablePercent <= 0) {
    batchBlockers.push("no traffic is marked batchable (batchable share is 0%)");
  } else if (!model.supportsBatch || clampFraction(model.batchDiscount) <= 0) {
    batchBlockers.push(`${model.name} does not offer a batch discount`);
  } else {
    // Batch discount on the batchable share of the pre-cache segment
    // cost — disjoint from the real-time share caching acted on.
    batchSaving = clampFraction(model.batchDiscount) * batchShare * segmentCost;
  }

  return { cacheSaving, batchSaving, cacheBlockers, batchBlockers };
}

/**
 * Estimated monthly cost of running the whole line on a single model:
 * baseline minus the caching/batch partition savings. No routing, no
 * committed discount. Used for the top-3 options table.
 */
export function estimateSingleModelMonthly(
  line: WorkloadLineInput,
  model: ModelInfo,
  options: Pick<EngineOptions, "prefixOverride" | "batchableOverride"> = {},
): number {
  const base = baselineCost(line, model);
  const { cacheSaving, batchSaving } = cacheBatchPartition({
    line,
    model,
    segmentRequests: nonNegative(line.requestsPerMonth),
    segmentCost: base,
    prefixPercent: options.prefixOverride ?? line.prefixPercent,
    batchablePercent: options.batchableOverride ?? line.batchablePercent,
  });
  return Math.max(0, base - cacheSaving - batchSaving);
}

/* ------------------------------------------------------------------ */
/* Top-3 options                                                       */
/* ------------------------------------------------------------------ */

/**
 * The (up to) three cheapest models meeting the line's minimum tier,
 * ranked by estimated monthly cost (baseline + caching/batch partition,
 * no routing/committed). The current model is included when it
 * qualifies and is cheap enough to make the cut.
 */
export function rankTopOptions(
  line: WorkloadLineInput,
  catalogue: readonly ModelInfo[] = MODELS,
  options: Pick<EngineOptions, "prefixOverride" | "batchableOverride"> = {},
): ModelOption[] {
  const minTier = minTierFor(line.taskType, line.quality);
  const qualifying = catalogue.filter((model) => meetsTier(model, line.taskType, minTier));

  const ranked = qualifying
    .map((model) => ({
      model,
      estimatedMonthly: estimateSingleModelMonthly(line, model, options),
      tier: model.tiers[line.taskType],
    }))
    .sort((a, b) => {
      if (Math.abs(a.estimatedMonthly - b.estimatedMonthly) > EPS) {
        return a.estimatedMonthly - b.estimatedMonthly;
      }
      const tierDiff = TIER_RANK[a.tier] - TIER_RANK[b.tier];
      if (tierDiff !== 0) return tierDiff;
      return a.model.name.localeCompare(b.model.name);
    })
    .slice(0, 3);

  return ranked.map((option, index) => {
    const { model } = option;
    const parts = [
      `${option.tier} for ${TASK_LABELS[line.taskType]}`,
      `${money(nonNegative(model.inputPer1M))} in / ${money(nonNegative(model.outputPer1M))} out per 1M tokens`,
      model.supportsCache ? "prompt caching supported" : "no prompt caching",
      model.supportsBatch && clampFraction(model.batchDiscount) > 0
        ? `batch −${Math.round(clampFraction(model.batchDiscount) * 100)}%`
        : "no batch discount",
    ];
    let tradeoff = parts.join("; ") + ".";
    if (index === 0) {
      tradeoff += " Cheapest qualifying option on these assumptions.";
    }
    if (model.id === line.modelId) {
      tradeoff += " Your current model.";
    }
    return {
      model,
      estimatedMonthly: option.estimatedMonthly,
      tier: option.tier,
      tradeoff,
      whyTierUrl: model.tierSourceUrl,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Per-line calculation                                                */
/* ------------------------------------------------------------------ */

function cheapestByBaseline(
  line: WorkloadLineInput,
  candidates: readonly ModelInfo[],
): { model: ModelInfo; cost: number } | null {
  let best: { model: ModelInfo; cost: number } | null = null;
  for (const model of candidates) {
    const cost = baselineCost(line, model);
    if (
      best === null ||
      cost < best.cost - EPS ||
      (Math.abs(cost - best.cost) <= EPS &&
        (TIER_RANK[model.tiers[line.taskType]] < TIER_RANK[best.model.tiers[line.taskType]] ||
          (model.tiers[line.taskType] === best.model.tiers[line.taskType] &&
            model.name.localeCompare(best.model.name) < 0)))
    ) {
      best = { model, cost };
    }
  }
  return best;
}

/**
 * Price one workload line through the full lever waterfall.
 * Throws if `line.modelId` is not in the catalogue — callers validate
 * model IDs against the catalogue before calculating.
 */
export function calculateLine(line: WorkloadLineInput, options: EngineOptions = {}): LineResult {
  const catalogue = options.catalogue ?? MODELS;
  const currentModel = catalogue.find((model) => model.id === line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown modelId: ${line.modelId}`);
  }

  const requests = nonNegative(line.requestsPerMonth);
  const prefixPercent = clampPercent(options.prefixOverride ?? line.prefixPercent);
  const batchablePercent = clampPercent(options.batchableOverride ?? line.batchablePercent);
  const committedDiscount = clampFraction(options.committedDiscount ?? DEFAULT_COMMITTED_DISCOUNT);

  const currentMonthly = baselineCost(line, currentModel);
  const minTier = minTierFor(line.taskType, line.quality);
  const warnings: string[] = [];

  if (requests <= 0) {
    warnings.push("Requests per month is 0, so this line costs nothing and saves nothing.");
  }
  if (nonNegative(line.avgInputTokens) <= 0 && nonNegative(line.avgOutputTokens) <= 0) {
    warnings.push("Average input and output tokens are both 0, so this line costs nothing.");
  }
  if (prefixPercent >= 100) {
    warnings.push(
      "Prefix share is 100%: this assumes the entire input is a repeated, cacheable prefix — worth verifying.",
    );
  }
  if (batchablePercent >= 100) {
    warnings.push(
      "Batchable share is 100%: this assumes every request can wait for batch processing.",
    );
  }
  if (currentMonthly > 0 && currentMonthly < MID_SAVING_THRESHOLD) {
    warnings.push(
      `Current spend on this line is small (${money(currentMonthly)}/month), so absolute savings are limited.`,
    );
  }

  /* Step 1a — downgrade candidate. */
  const downgrade = cheapestByBaseline(
    line,
    catalogue.filter((model) => meetsTier(model, line.taskType, minTier)),
  );
  const downgradeCost = downgrade?.cost ?? currentMonthly;
  const downgradeSaving = currentMonthly - downgradeCost;

  /* Step 1b — routing candidate. */
  const easyShare = clampPercent(
    options.routingEasyShareOverride ?? ROUTING_EASY_SHARE[line.taskType],
  );
  const easyTier = easyTierFor(minTier);
  const small = cheapestByBaseline(
    line,
    catalogue.filter((model) => {
      const tier = model.tiers[line.taskType];
      return (tier === "T3" || tier === "T4") && TIER_RANK[tier] <= TIER_RANK[easyTier];
    }),
  );
  const routingIsCurrent = small !== null && small.model.id === currentModel.id;
  const routingCost =
    small === null || routingIsCurrent
      ? currentMonthly
      : (easyShare / 100) * small.cost + (1 - easyShare / 100) * currentMonthly;
  const routingSaving = currentMonthly - routingCost;

  /* Pick the winner; never increase cost; ties prefer downgrade. */
  const downgradeWins =
    downgrade !== null && downgradeSaving > EPS && downgradeSaving >= routingSaving - EPS;
  const routingWins = !downgradeWins && small !== null && routingSaving > EPS;

  let segments: LineSegment[];
  let recommendedModel: ModelInfo;
  let recommendedLabel: string;
  let reason: string;
  let costAfterStep1: number;
  let routingEasySharePercent: number | null = null;

  const downgradeTrace: LeverTrace = {
    lever: "downgrade",
    beforeMonthly: currentMonthly,
    afterMonthly: currentMonthly,
    savingMonthly: 0,
    modelId: downgrade?.model.id ?? null,
    modelLabel: downgrade ? modelLabel(downgrade.model) : null,
    reason: "",
    applied: false,
  };
  const routingTrace: LeverTrace = {
    lever: "routing",
    beforeMonthly: currentMonthly,
    afterMonthly: currentMonthly,
    savingMonthly: 0,
    modelId: small?.model.id ?? null,
    modelLabel: small ? modelLabel(small.model) : null,
    reason: "",
    applied: false,
  };

  if (downgradeWins && downgrade) {
    costAfterStep1 = downgradeCost;
    segments = [
      {
        model: downgrade.model,
        sharePercent: 100,
        requestsPerMonth: requests,
        monthlyAfterStep1: downgradeCost,
      },
    ];
    recommendedModel = downgrade.model;
    recommendedLabel = modelLabel(downgrade.model);
    reason =
      `${downgrade.model.name} is the cheapest model meeting ${minTier} ` +
      `for ${TASK_LABELS[line.taskType]} on this token mix: ` +
      `${money(currentMonthly)} → ${money(downgradeCost)}/month before ` +
      `caching, batch and committed-capacity savings.`;
    downgradeTrace.applied = true;
    downgradeTrace.afterMonthly = downgradeCost;
    downgradeTrace.savingMonthly = downgradeSaving;
    downgradeTrace.reason = reason;
    routingTrace.reason =
      small === null
        ? `No small (T3/T4) model clears the easy-subtask bar (${easyTier}) for ${TASK_LABELS[line.taskType]}; also mutually exclusive with downgrade, which was applied.`
        : routingIsCurrent
          ? `${currentModel.name} is already the cheapest small model, so routing would save nothing; also mutually exclusive with downgrade, which saved more.`
          : `Mutually exclusive with downgrade, which saved more (${money(downgradeSaving)} vs ${money(Math.max(0, routingSaving))}/month).`;
  } else if (routingWins && small) {
    costAfterStep1 = routingCost;
    routingEasySharePercent = easyShare;
    segments = [
      {
        model: small.model,
        sharePercent: easyShare,
        requestsPerMonth: (requests * easyShare) / 100,
        monthlyAfterStep1: (easyShare / 100) * small.cost,
      },
      {
        model: currentModel,
        sharePercent: 100 - easyShare,
        requestsPerMonth: (requests * (100 - easyShare)) / 100,
        monthlyAfterStep1: (1 - easyShare / 100) * currentMonthly,
      },
    ].filter((segment) => segment.sharePercent > 0);
    recommendedModel = small.model;
    recommendedLabel =
      `${modelLabel(small.model)} (${easyShare}% easy) + ` +
      `${modelLabel(currentModel)} (${100 - easyShare}% hard)`;
    reason =
      `Route the easiest ${easyShare}% of ${TASK_LABELS[line.taskType]} ` +
      `requests to ${small.model.name} (${small.model.tiers[line.taskType]} ` +
      `for this task) and keep the rest on ${currentModel.name}: ` +
      `${money(currentMonthly)} → ${money(routingCost)}/month before ` +
      `caching, batch and committed-capacity savings.`;
    routingTrace.applied = true;
    routingTrace.afterMonthly = routingCost;
    routingTrace.savingMonthly = routingSaving;
    routingTrace.reason = reason;
    routingTrace.modelLabel = recommendedLabel;
    downgradeTrace.reason =
      downgrade === null
        ? `No model in the catalogue meets ${minTier} for ${TASK_LABELS[line.taskType]}; mutually exclusive with routing, which was applied.`
        : downgrade.model.id === currentModel.id
          ? `${currentModel.name} is already the cheapest model meeting ${minTier} for ${TASK_LABELS[line.taskType]}, so a straight downgrade saves nothing; mutually exclusive with routing, which saved more.`
          : `Mutually exclusive with routing, which saved more (${money(routingSaving)} vs ${money(Math.max(0, downgradeSaving))}/month).`;
  } else {
    costAfterStep1 = currentMonthly;
    segments = [
      {
        model: currentModel,
        sharePercent: 100,
        requestsPerMonth: requests,
        monthlyAfterStep1: currentMonthly,
      },
    ];
    recommendedModel = currentModel;
    recommendedLabel = modelLabel(currentModel);
    reason =
      downgrade !== null && downgrade.model.id === currentModel.id
        ? `${currentModel.name} is already the cheapest model meeting ${minTier} for ${TASK_LABELS[line.taskType]}; any remaining saving comes from caching, batch and committed capacity.`
        : `No cheaper model meets ${minTier} for ${TASK_LABELS[line.taskType]}, and routing easy traffic to a small model would not save money either; any remaining saving comes from caching, batch and committed capacity.`;
    downgradeTrace.reason =
      downgrade === null
        ? `No model in the catalogue meets ${minTier} for ${TASK_LABELS[line.taskType]}.`
        : downgrade.model.id === currentModel.id
          ? `${currentModel.name} is already the cheapest model meeting ${minTier} for ${TASK_LABELS[line.taskType]}.`
          : `Cheapest qualifying model (${downgrade.model.name}) would not reduce cost on this token mix.`;
    routingTrace.reason =
      small === null
        ? `No small (T3/T4) model clears the easy-subtask bar (${easyTier}) for ${TASK_LABELS[line.taskType]}.`
        : routingIsCurrent
          ? `${currentModel.name} is already the cheapest small model, so routing would save nothing.`
          : easyShare <= 0
            ? "Easy-traffic share is 0%, so there is nothing to route."
            : `Routing ${easyShare}% of requests to ${small.model.name} would not reduce cost on this token mix.`;
    warnings.push(`Recommended model is the same as the current model (${currentModel.name}).`);
  }

  /* Steps 2–3 — caching then batch, per segment, disjoint partition. */
  let cacheSaving = 0;
  let batchSaving = 0;
  const cacheBlockers: string[] = [];
  const batchBlockers: string[] = [];
  for (const segment of segments) {
    const partition = cacheBatchPartition({
      line,
      model: segment.model,
      segmentRequests: segment.requestsPerMonth,
      segmentCost: segment.monthlyAfterStep1,
      prefixPercent,
      batchablePercent,
    });
    cacheSaving += partition.cacheSaving;
    batchSaving += partition.batchSaving;
    cacheBlockers.push(...partition.cacheBlockers);
    batchBlockers.push(...partition.batchBlockers);
  }
  const afterCache = Math.max(0, costAfterStep1 - cacheSaving);
  const selfServeMonthly = Math.max(0, afterCache - batchSaving);

  const segmentLabel = segments.map((s) => modelLabel(s.model)).join(" + ");
  const segmentModelId = segments.length === 1 ? (segments[0]?.model.id ?? null) : null;

  const uniqueCacheBlockers = [...new Set(cacheBlockers)];
  const uniqueBatchBlockers = [...new Set(batchBlockers)];

  if (prefixPercent > 0 && cacheSaving <= EPS) {
    for (const blocker of uniqueCacheBlockers) {
      warnings.push(`Caching saves nothing here: ${blocker}.`);
    }
  }
  if (batchablePercent > 0 && batchSaving <= EPS) {
    for (const blocker of uniqueBatchBlockers) {
      warnings.push(`Batch saves nothing here: ${blocker}.`);
    }
  }

  const cachingTrace: LeverTrace = {
    lever: "caching",
    beforeMonthly: costAfterStep1,
    afterMonthly: afterCache,
    savingMonthly: cacheSaving,
    modelId: segmentModelId,
    modelLabel: segmentLabel,
    reason:
      cacheSaving > EPS
        ? `Cache the repeated ${prefixPercent}% prefix on ${segmentLabel} ` +
          `(blended write/read price: ${Math.round(CACHE_WRITE_SHARE * 100)}% writes, ` +
          `${Math.round((1 - CACHE_WRITE_SHARE) * 100)}% reads), counted on the ` +
          `real-time ${100 - batchablePercent}% of traffic only so it never ` +
          `double-counts with batch.`
        : `No caching saving: ${uniqueCacheBlockers.join("; ") || "nothing cacheable on these assumptions"}.`,
    applied: cacheSaving > EPS,
  };

  const batchTrace: LeverTrace = {
    lever: "batch",
    beforeMonthly: afterCache,
    afterMonthly: selfServeMonthly,
    savingMonthly: batchSaving,
    modelId: segmentModelId,
    modelLabel: segmentLabel,
    reason:
      batchSaving > EPS
        ? `Run the batchable ${batchablePercent}% of traffic through ` +
          `${segmentLabel}'s batch API. The discount applies to the batchable ` +
          `share of the pre-cache cost, disjoint from the real-time share ` +
          `caching acted on, so the two never stack on the same request.`
        : `No batch saving: ${uniqueBatchBlockers.join("; ") || "nothing batchable on these assumptions"}.`,
    applied: batchSaving > EPS,
  };

  /* Step 4 — committed capacity on what remains. */
  const committedSaving = committedDiscount * selfServeMonthly;
  const optimisedMonthly = Math.max(0, selfServeMonthly - committedSaving);
  const committedTrace: LeverTrace = {
    lever: "committed",
    beforeMonthly: selfServeMonthly,
    afterMonthly: optimisedMonthly,
    savingMonthly: committedSaving,
    modelId: null,
    modelLabel: "Meterline committed capacity",
    reason:
      committedSaving > EPS
        ? `${Math.round(committedDiscount * 100)}% committed-capacity discount ` +
          `on the remaining ${money(selfServeMonthly)}/month. Shown separately: ` +
          `the self-serve saving above does not depend on it.`
        : "No committed-capacity saving on these assumptions.",
    applied: committedSaving > EPS,
  };

  const savingMonthly = currentMonthly - optimisedMonthly;

  return {
    line,
    currentModel,
    currentMonthly,
    recommendedModel,
    recommendedLabel,
    optimisedMonthly,
    selfServeMonthly,
    savingMonthly,
    savingPercent: currentMonthly > EPS ? (savingMonthly / currentMonthly) * 100 : 0,
    annualSaving: savingMonthly * 12,
    levers: [downgradeTrace, routingTrace, cachingTrace, batchTrace, committedTrace],
    topOptions: rankTopOptions(line, catalogue, {
      prefixOverride: prefixPercent,
      batchableOverride: batchablePercent,
    }),
    warnings: [...new Set(warnings)],
    reason,
    segments,
    routingEasySharePercent,
  };
}

/* ------------------------------------------------------------------ */
/* Whole-report calculation                                            */
/* ------------------------------------------------------------------ */

export function calculateReport(
  lines: readonly WorkloadLineInput[],
  options: EngineOptions = {},
): ReportResult {
  const lineResults = lines.map((line) => calculateLine(line, options));

  const currentMonthly = lineResults.reduce((sum, result) => sum + result.currentMonthly, 0);
  const optimisedMonthly = lineResults.reduce((sum, result) => sum + result.optimisedMonthly, 0);
  const selfServeMonthly = lineResults.reduce((sum, result) => sum + result.selfServeMonthly, 0);
  const savingMonthly = currentMonthly - optimisedMonthly;

  const leverTotals: Record<LeverId, number> = {
    downgrade: 0,
    routing: 0,
    caching: 0,
    batch: 0,
    committed: 0,
  };
  for (const result of lineResults) {
    for (const trace of result.levers) {
      if (trace.applied) leverTotals[trace.lever] += trace.savingMonthly;
    }
  }

  const warnings: string[] = [];
  if (lineResults.length === 0) {
    warnings.push("No workload lines to calculate.");
  }
  for (const result of lineResults) {
    for (const warning of result.warnings) {
      warnings.push(lineResults.length > 1 ? `${result.line.label}: ${warning}` : warning);
    }
  }

  return {
    lines: lineResults,
    currentMonthly,
    optimisedMonthly,
    selfServeMonthly,
    savingMonthly,
    annualSaving: savingMonthly * 12,
    savingPercent: currentMonthly > EPS ? (savingMonthly / currentMonthly) * 100 : 0,
    leverTotals,
    band: qualityBand(savingMonthly),
    warnings: [...new Set(warnings)],
  };
}
