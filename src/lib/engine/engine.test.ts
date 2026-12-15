import { describe, expect, it } from "vitest";

import type { ModelInfo } from "@/lib/data/models";
import type { QualityTier, TaskType, WorkloadLineInput } from "@/lib/types";

import {
  baselineCost,
  calculateLine,
  calculateReport,
  minTierFor,
  qualityBand,
  rankTopOptions,
  ROUTING_EASY_SHARE,
} from "./index";

/* ------------------------------------------------------------------ */
/* Synthetic catalogue — tests never depend on real prices.            */
/*                                                                     */
/* Line volumes (default): 100k requests, 2,000 in / 500 out tokens.   */
/*   frontier $10/$30 → $3,500/mo   mid $2/$6 → $700/mo                */
/*   pricey-mid $3/$9 → $1,050/mo   small $0.20/$0.60 → $70/mo         */
/*   tiny $0.05/$0.15 → $17.50/mo                                      */
/* ------------------------------------------------------------------ */

function allTiers(
  tier: QualityTier,
  overrides: Partial<Record<TaskType, QualityTier>> = {},
): Record<TaskType, QualityTier> {
  return {
    chat: tier,
    "classification-extraction": tier,
    summarisation: tier,
    "code-generation": tier,
    "rag-qa": tier,
    "agentic-multi-step": tier,
    ...overrides,
  };
}

function makeModel(overrides: Partial<ModelInfo> & { id: string }): ModelInfo {
  return {
    provider: "openai",
    providerLabel: "Synthetic",
    name: overrides.id,
    familyTier: "mid",
    inputPer1M: 1,
    outputPer1M: 2,
    cacheWritePer1M: 1.25,
    cacheReadPer1M: 0.1,
    batchDiscount: 0.5,
    supportsCache: true,
    supportsBatch: true,
    minCacheTokens: 512,
    tiers: allTiers("T2"),
    tierSourceUrl: "https://example.com/tiers",
    sourceUrl: "https://example.com/pricing",
    checkedDate: "2026-12-16",
    verification: "verified",
    ...overrides,
  };
}

const frontier = makeModel({
  id: "frontier",
  name: "Frontier One",
  familyTier: "flagship",
  inputPer1M: 10,
  outputPer1M: 30,
  cacheWritePer1M: 12.5,
  cacheReadPer1M: 1,
  minCacheTokens: 1024,
  tiers: allTiers("T1"),
});
const mid = makeModel({
  id: "mid",
  name: "Mid Two",
  inputPer1M: 2,
  outputPer1M: 6,
  cacheWritePer1M: 2.5,
  cacheReadPer1M: 0.2,
  tiers: allTiers("T2"),
});
const priceyMid = makeModel({
  id: "pricey-mid",
  name: "Pricey Mid",
  inputPer1M: 3,
  outputPer1M: 9,
  tiers: allTiers("T2"),
});
const small = makeModel({
  id: "small",
  name: "Small Three",
  familyTier: "small",
  inputPer1M: 0.2,
  outputPer1M: 0.6,
  cacheWritePer1M: 0.25,
  cacheReadPer1M: 0.02,
  tiers: allTiers("T3"),
});
const tiny = makeModel({
  id: "tiny",
  name: "Tiny Four",
  familyTier: "small",
  inputPer1M: 0.05,
  outputPer1M: 0.15,
  tiers: allTiers("T4"),
});

const catalogue = [frontier, mid, priceyMid, small, tiny];

function makeLine(overrides: Partial<WorkloadLineInput> = {}): WorkloadLineInput {
  return {
    id: "line-1",
    label: "support bot",
    modelId: "frontier",
    requestsPerMonth: 100_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskType: "chat",
    quality: "good-enough",
    prefixPercent: 0,
    batchablePercent: 0,
    ...overrides,
  };
}

function lever(result: ReturnType<typeof calculateLine>, id: string) {
  const trace = result.levers.find((entry) => entry.lever === id);
  if (!trace) throw new Error(`missing lever trace: ${id}`);
  return trace;
}

describe("baseline math", () => {
  it("prices requests × (input + output tokens) per 1M", () => {
    // 100k × (2000×$10 + 500×$30) / 1e6 = $3,500
    expect(baselineCost(makeLine(), frontier)).toBeCloseTo(3500, 9);
    expect(baselineCost(makeLine(), mid)).toBeCloseTo(700, 9);
    expect(baselineCost(makeLine({ requestsPerMonth: 0 }), frontier)).toBe(0);
  });
});

describe("tier matrix and routing shares", () => {
  it("minTierFor follows the quality matrix", () => {
    expect(minTierFor("chat", "must-stay-frontier")).toBe("T1");
    expect(minTierFor("agentic-multi-step", "must-stay-frontier")).toBe("T1");
    expect(minTierFor("chat", "good-enough")).toBe("T2");
    expect(minTierFor("agentic-multi-step", "good-enough")).toBe("T1");
    expect(minTierFor("chat", "cheapest-that-works")).toBe("T3");
    expect(minTierFor("code-generation", "cheapest-that-works")).toBe("T2");
    expect(minTierFor("agentic-multi-step", "cheapest-that-works")).toBe("T2");
  });

  it("routing easy shares are the documented assumptions", () => {
    expect(ROUTING_EASY_SHARE).toEqual({
      chat: 60,
      "classification-extraction": 80,
      summarisation: 50,
      "code-generation": 30,
      "rag-qa": 50,
      "agentic-multi-step": 20,
    });
  });

  it("qualityBand uses the PRD thresholds", () => {
    expect(qualityBand(1000.01)).toBe("qualified");
    expect(qualityBand(1000)).toBe("mid");
    expect(qualityBand(50)).toBe("mid");
    expect(qualityBand(49.99)).toBe("efficient");
    expect(qualityBand(0)).toBe("efficient");
  });
});

describe("downgrade vs routing", () => {
  it("downgrade picks the cheapest model meeting the minimum tier", () => {
    // good-enough chat → min T2. Small/tiny are cheaper but T3/T4, so
    // they must not be picked; pricey-mid qualifies but costs more.
    const result = calculateLine(makeLine(), { catalogue });
    expect(result.currentMonthly).toBeCloseTo(3500, 9);
    expect(result.recommendedModel.id).toBe("mid");
    const downgrade = lever(result, "downgrade");
    expect(downgrade.applied).toBe(true);
    expect(downgrade.afterMonthly).toBeCloseTo(700, 9);
    expect(downgrade.savingMonthly).toBeCloseTo(2800, 9);
    // Routing (60% to small: 0.6×70 + 0.4×3500 = 1442) loses.
    const routing = lever(result, "routing");
    expect(routing.applied).toBe(false);
    expect(routing.savingMonthly).toBe(0);
    expect(routing.reason).toContain("Mutually exclusive");
  });

  it("routing is chosen when it saves more than downgrade", () => {
    // Mid model barely cheaper than frontier: downgrade saves only
    // $350, routing 60% of chat to small saves $2,058.
    const nearFrontierMid = makeModel({
      id: "near-mid",
      name: "Near Mid",
      inputPer1M: 9,
      outputPer1M: 27,
      tiers: allTiers("T2"),
    });
    const result = calculateLine(makeLine(), {
      catalogue: [frontier, nearFrontierMid, small],
    });
    const routing = lever(result, "routing");
    expect(routing.applied).toBe(true);
    expect(routing.afterMonthly).toBeCloseTo(1442, 9);
    expect(routing.savingMonthly).toBeCloseTo(2058, 9);
    const downgrade = lever(result, "downgrade");
    expect(downgrade.applied).toBe(false);
    expect(downgrade.savingMonthly).toBe(0);
    expect(downgrade.reason).toContain("Mutually exclusive with routing");
    expect(result.routingEasySharePercent).toBe(60);
    expect(result.segments).toHaveLength(2);
    expect(result.recommendedLabel).toContain("60% easy");
    expect(result.recommendedLabel).toContain("40% hard");
  });

  it("must-stay-frontier lines can still route easy traffic to small", () => {
    const result = calculateLine(
      makeLine({
        quality: "must-stay-frontier",
        taskType: "classification-extraction",
      }),
      { catalogue },
    );
    // Downgrade: frontier is the only T1. Routing: 80% easy to small.
    expect(lever(result, "downgrade").applied).toBe(false);
    const routing = lever(result, "routing");
    expect(routing.applied).toBe(true);
    expect(routing.afterMonthly).toBeCloseTo(0.8 * 70 + 0.2 * 3500, 9);
  });

  it("never increases cost when no lever helps", () => {
    // Already on the cheapest small model; the cheapest model meeting
    // the T3 floor (small, $70) costs more than staying on tiny.
    const result = calculateLine(makeLine({ modelId: "tiny", quality: "cheapest-that-works" }), {
      catalogue,
    });
    expect(result.recommendedModel.id).toBe("tiny");
    expect(lever(result, "downgrade").applied).toBe(false);
    expect(lever(result, "routing").applied).toBe(false);
    expect(lever(result, "routing").reason).toContain("already the cheapest small model");
    expect(result.optimisedMonthly).toBeLessThanOrEqual(result.currentMonthly);
    expect(result.warnings.join(" ")).toContain("same as the current model");
  });
});

describe("caching and batch", () => {
  it("caching is priced on the downgraded model, not the original", () => {
    const result = calculateLine(makeLine({ prefixPercent: 50 }), {
      catalogue,
    });
    // Downgraded to mid ($2 in). Prefix = 1,000 tokens.
    // Effective prefix price = 0.05×2.5 + 0.95×0.2 = $0.315.
    // Saving = 100k × 1000 × (2 − 0.315) / 1e6 = $168.50.
    // (On frontier prices it would wrongly be $842.50.)
    const caching = lever(result, "caching");
    expect(caching.applied).toBe(true);
    expect(caching.modelId).toBe("mid");
    expect(caching.savingMonthly).toBeCloseTo(168.5, 9);
    expect(result.selfServeMonthly).toBeCloseTo(700 - 168.5, 9);
  });

  it("batch discount applies only to the batchable share", () => {
    const result = calculateLine(makeLine({ batchablePercent: 40 }), {
      catalogue,
    });
    // After downgrade $700; batch = 50% × 40% × 700 = $140.
    const batch = lever(result, "batch");
    expect(batch.applied).toBe(true);
    expect(batch.savingMonthly).toBeCloseTo(140, 9);
    expect(result.selfServeMonthly).toBeCloseTo(560, 9);
    // Committed: 20% of the remaining $560.
    expect(lever(result, "committed").savingMonthly).toBeCloseTo(112, 9);
    expect(result.optimisedMonthly).toBeCloseTo(448, 9);
  });

  it("cache and batch act on disjoint traffic (no double counting)", () => {
    const result = calculateLine(makeLine({ prefixPercent: 50, batchablePercent: 40 }), {
      catalogue,
    });
    // Full cache saving $168.50 counts on the 60% real-time share only:
    // $101.10. Batch = 50% × 40% × $700 (pre-cache basis) = $140.
    expect(lever(result, "caching").savingMonthly).toBeCloseTo(101.1, 9);
    expect(lever(result, "batch").savingMonthly).toBeCloseTo(140, 9);
    expect(result.selfServeMonthly).toBeCloseTo(700 - 101.1 - 140, 9);
  });

  it("100% batchable leaves nothing for caching to save on", () => {
    const result = calculateLine(makeLine({ prefixPercent: 50, batchablePercent: 100 }), {
      catalogue,
    });
    expect(lever(result, "caching").applied).toBe(false);
    expect(lever(result, "caching").savingMonthly).toBe(0);
    expect(lever(result, "batch").savingMonthly).toBeCloseTo(350, 9);
    expect(result.warnings.join(" ")).toContain("Batchable share is 100%");
  });

  it("0% prefix means no caching saving, with a stated reason", () => {
    const result = calculateLine(makeLine({ prefixPercent: 0 }), {
      catalogue,
    });
    const caching = lever(result, "caching");
    expect(caching.applied).toBe(false);
    expect(caching.savingMonthly).toBe(0);
    expect(caching.reason).toContain("no repeated prefix");
  });

  it("no cache support on the resulting model saves nothing and warns", () => {
    const noCacheMid = makeModel({
      id: "mid",
      name: "Mid Two",
      inputPer1M: 2,
      outputPer1M: 6,
      supportsCache: false,
      cacheReadPer1M: null,
      cacheWritePer1M: null,
      tiers: allTiers("T2"),
    });
    const result = calculateLine(makeLine({ prefixPercent: 50 }), {
      catalogue: [frontier, noCacheMid, small],
    });
    expect(result.recommendedModel.id).toBe("mid");
    expect(lever(result, "caching").applied).toBe(false);
    expect(lever(result, "caching").savingMonthly).toBe(0);
    expect(result.warnings.join(" ")).toContain("does not support prompt caching");
  });

  it("prefix below the model's minimum cacheable size saves nothing", () => {
    // Prefix = 10% of 2,000 = 200 tokens < mid's 512 minimum.
    const result = calculateLine(makeLine({ prefixPercent: 10 }), {
      catalogue,
    });
    expect(lever(result, "caching").applied).toBe(false);
    expect(lever(result, "caching").reason).toContain("minimum cacheable prefix");
  });
});

describe("exact contribution identity", () => {
  it("applied lever savings sum exactly to the total saving", () => {
    const result = calculateLine(
      makeLine({
        quality: "must-stay-frontier",
        taskType: "classification-extraction",
        prefixPercent: 60,
        batchablePercent: 30,
      }),
      { catalogue },
    );
    const appliedSum = result.levers
      .filter((trace) => trace.applied)
      .reduce((sum, trace) => sum + trace.savingMonthly, 0);
    expect(appliedSum).toBeCloseTo(result.savingMonthly, 9);
    expect(result.savingMonthly).toBeCloseTo(result.currentMonthly - result.optimisedMonthly, 9);
    for (const trace of result.levers.filter((entry) => entry.applied)) {
      expect(trace.savingMonthly).toBeCloseTo(trace.beforeMonthly - trace.afterMonthly, 9);
    }
  });

  it("report lever totals sum to the report saving", () => {
    const report = calculateReport(
      [
        makeLine({ id: "a", prefixPercent: 50, batchablePercent: 40 }),
        makeLine({
          id: "b",
          label: "ticket tagging",
          taskType: "classification-extraction",
          quality: "must-stay-frontier",
          prefixPercent: 60,
          batchablePercent: 80,
        }),
      ],
      { catalogue },
    );
    const leverSum = Object.values(report.leverTotals).reduce((sum, value) => sum + value, 0);
    expect(leverSum).toBeCloseTo(report.savingMonthly, 9);
    expect(report.annualSaving).toBeCloseTo(report.savingMonthly * 12, 9);
    expect(report.band).toBe("qualified");
    expect(report.currentMonthly).toBeCloseTo(7000, 9);
  });
});

describe("top options and edges", () => {
  it("top-3 lists cheapest tier-qualifying models with tradeoffs", () => {
    const options = rankTopOptions(makeLine(), catalogue);
    expect(options.map((option) => option.model.id)).toEqual(["mid", "pricey-mid", "frontier"]);
    expect(options[0]?.estimatedMonthly).toBeCloseTo(700, 9);
    expect(options[0]?.tier).toBe("T2");
    expect(options[0]?.whyTierUrl).toBe("https://example.com/tiers");
    expect(options[0]?.tradeoff).toContain("Cheapest qualifying");
    expect(options[2]?.tradeoff).toContain("Your current model");
  });

  it("zero-volume line costs and saves nothing, without dividing by zero", () => {
    const result = calculateLine(makeLine({ requestsPerMonth: 0, prefixPercent: 50 }), {
      catalogue,
    });
    expect(result.currentMonthly).toBe(0);
    expect(result.optimisedMonthly).toBe(0);
    expect(result.savingMonthly).toBe(0);
    expect(result.savingPercent).toBe(0);
    expect(result.warnings.join(" ")).toContain("Requests per month is 0");
  });

  it("what-if overrides replace line percentages", () => {
    const result = calculateLine(makeLine({ batchablePercent: 0 }), {
      catalogue,
      batchableOverride: 50,
    });
    // Batch = 50% discount × 50% share × $700 after downgrade.
    expect(lever(result, "batch").savingMonthly).toBeCloseTo(175, 9);
  });

  it("unknown modelId throws instead of guessing", () => {
    expect(() => calculateLine(makeLine({ modelId: "nope" }), { catalogue })).toThrow(
      "Unknown modelId: nope",
    );
  });
});
