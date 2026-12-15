import { describe, expect, it } from "vitest";

import type { ReportResult } from "@/lib/types";

import { buildWaterfallSteps } from "./waterfall-steps";

function makeResult(leverTotals: ReportResult["leverTotals"]): ReportResult {
  const saving =
    leverTotals.downgrade +
    leverTotals.routing +
    leverTotals.caching +
    leverTotals.batch +
    leverTotals.committed;
  return {
    lines: [],
    currentMonthly: 1000,
    optimisedMonthly: 1000 - saving,
    selfServeMonthly: 1000 - saving + leverTotals.committed,
    savingMonthly: saving,
    annualSaving: saving * 12,
    savingPercent: saving / 10,
    leverTotals,
    band: "mid",
    warnings: [],
  };
}

describe("buildWaterfallSteps", () => {
  it("keeps exact lever order and telescopes to the optimised total", () => {
    const steps = buildWaterfallSteps(
      makeResult({ downgrade: 300, routing: 0, caching: 50, batch: 20, committed: 126 }),
    );
    expect(steps.map((step) => step.label)).toEqual([
      "Baseline",
      "Downgrade",
      "Caching",
      "Batch",
      "Committed",
      "Optimised",
    ]);
    expect(steps.map((step) => step.totalAfter)).toEqual([1000, 700, 650, 630, 504, 504]);
    // Floating-bar geometry: base + delta reaches the previous total.
    for (let i = 1; i < steps.length - 1; i += 1) {
      const step = steps[i];
      const previous = steps[i - 1];
      expect(step && previous && step.base + step.delta).toBe(previous?.totalAfter);
    }
  });

  it("labels the combined step by whichever of downgrade/routing contributed", () => {
    const routingOnly = buildWaterfallSteps(
      makeResult({ downgrade: 0, routing: 100, caching: 0, batch: 0, committed: 0 }),
    );
    expect(routingOnly[1]?.label).toBe("Routing");

    const both = buildWaterfallSteps(
      makeResult({ downgrade: 100, routing: 100, caching: 0, batch: 0, committed: 0 }),
    );
    expect(both[1]?.label).toBe("Downgrade / routing");
    expect(both[1]?.saving).toBe(200);
  });
});
