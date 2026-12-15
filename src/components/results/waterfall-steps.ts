import type { ReportResult } from "@/lib/types";

/**
 * Waterfall steps in exact lever order:
 * Baseline → Downgrade/Routing → Caching → Batch → Committed → Optimised.
 *
 * Downgrade and routing are mutually exclusive per line, so they share one
 * step; the label names whichever actually contributed ("Downgrade",
 * "Routing", or "Downgrade / routing" when different lines chose each).
 * Savings telescope: baseline − Σ step savings = optimised.
 */
export interface WaterfallStep {
  key: "baseline" | "step1" | "caching" | "batch" | "committed" | "optimised";
  label: string;
  /** Monthly cost after this step. */
  totalAfter: number;
  /** Saving contributed by this step (0 for baseline/optimised anchors). */
  saving: number;
  /** Floating-bar geometry for the chart: invisible base + visible delta. */
  base: number;
  delta: number;
  kind: "current" | "saving" | "committed" | "optimised";
}

export function buildWaterfallSteps(result: ReportResult): WaterfallStep[] {
  const { leverTotals } = result;
  const step1Saving = leverTotals.downgrade + leverTotals.routing;
  const step1Label =
    leverTotals.downgrade > 0 && leverTotals.routing > 0
      ? "Downgrade / routing"
      : leverTotals.routing > 0
        ? "Routing"
        : leverTotals.downgrade > 0
          ? "Downgrade"
          : "Downgrade / routing";

  const savings: {
    key: WaterfallStep["key"];
    label: string;
    saving: number;
    kind: WaterfallStep["kind"];
  }[] = [
    { key: "step1", label: step1Label, saving: step1Saving, kind: "saving" },
    { key: "caching", label: "Caching", saving: leverTotals.caching, kind: "saving" },
    { key: "batch", label: "Batch", saving: leverTotals.batch, kind: "saving" },
    { key: "committed", label: "Committed", saving: leverTotals.committed, kind: "committed" },
  ];

  const steps: WaterfallStep[] = [
    {
      key: "baseline",
      label: "Baseline",
      totalAfter: result.currentMonthly,
      saving: 0,
      base: 0,
      delta: result.currentMonthly,
      kind: "current",
    },
  ];

  let running = result.currentMonthly;
  for (const step of savings) {
    const after = running - step.saving;
    steps.push({
      key: step.key,
      label: step.label,
      totalAfter: after,
      saving: step.saving,
      base: after,
      delta: step.saving,
      kind: step.kind,
    });
    running = after;
  }

  steps.push({
    key: "optimised",
    label: "Optimised",
    totalAfter: result.optimisedMonthly,
    saving: 0,
    base: 0,
    delta: result.optimisedMonthly,
    kind: "optimised",
  });

  return steps;
}
