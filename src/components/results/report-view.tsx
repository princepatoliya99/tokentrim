"use client";

import { ArrowRight, TriangleAlert } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { calculateReport, ROUTING_EASY_SHARE } from "@/lib/engine";
import type { ReportResult, WorkloadLineInput } from "@/lib/types";

import { AssumptionsDrawer } from "./assumptions-drawer";
import { CtaSection } from "./cta-section";
import { LineCard } from "./line-card";
import { ReceiptHero } from "./receipt-hero";
import { ShareBar } from "./share-bar";
import { WaterfallChart } from "./waterfall-chart";
import { hasOverrides, NO_OVERRIDES, WhatIfPanel, type WhatIfOverrides } from "./what-if";

export interface ReportViewProps {
  /** The saved/computed report. What-if sliders recompute a local copy. */
  result: ReportResult;
  lines: WorkloadLineInput[];
  reportId: string | null;
  /** True on the public /r/[id] page: sticky "run your own" banner. */
  isPublic?: boolean;
}

function average(values: number[], fallback: number): number {
  if (values.length === 0) return fallback;
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

/**
 * The full audited receipt, shared by /results (your own audit) and
 * /r/[id] (public share link): printing hero, waterfall, per-line cards,
 * what-if sliders, assumptions drawer, band-based CTA and share bar.
 *
 * What-if overrides recompute hero/chart/lines locally and are labelled
 * "not saved"; the CTA and share figures always reflect the real report.
 */
export function ReportView({ result, lines, reportId, isPublic = false }: ReportViewProps) {
  const [overrides, setOverrides] = React.useState<WhatIfOverrides>(NO_OVERRIDES);
  const whatIfActive = hasOverrides(overrides);

  const displayResult = React.useMemo<ReportResult>(() => {
    if (!whatIfActive || lines.length === 0) return result;
    try {
      return calculateReport(lines, {
        routingEasyShareOverride: overrides.routingEasyShareOverride ?? undefined,
        batchableOverride: overrides.batchableOverride ?? undefined,
        prefixOverride: overrides.prefixOverride ?? undefined,
      });
    } catch {
      return result;
    }
  }, [lines, overrides, result, whatIfActive]);

  const defaults = React.useMemo(
    () => ({
      routing: average(
        lines.map((line) => ROUTING_EASY_SHARE[line.taskType]),
        50,
      ),
      batchable: average(
        lines.map((line) => line.batchablePercent),
        0,
      ),
      prefix: average(
        lines.map((line) => line.prefixPercent),
        0,
      ),
    }),
    [lines],
  );

  return (
    <div>
      {isPublic ? (
        <div className="sticky top-0 z-40 border-b border-line bg-ink text-paper">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <p className="text-sm">
              This is a shared TokenTrim audit. Your bill will differ — audit it free.
            </p>
            <Button asChild size="sm">
              <Link href="/audit">
                Run your own audit <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
      ) : null}

      <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        <ReceiptHero result={displayResult} whatIfActive={whatIfActive} />

        {displayResult.warnings.length > 0 ? (
          <section
            aria-label="Report warnings"
            className="rounded-card border border-line bg-card p-5"
          >
            <h2 className="flex items-center gap-2 font-display text-lg">
              <TriangleAlert className="size-5" aria-hidden /> Worth double-checking
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
              {displayResult.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <WaterfallChart result={displayResult} />

        <section aria-label="Workload lines" className="space-y-6">
          <h2 className="font-display text-3xl tracking-tight">Line by line</h2>
          {displayResult.lines.map((lineResult) => (
            <LineCard key={lineResult.line.id} lineResult={lineResult} />
          ))}
        </section>

        <WhatIfPanel
          overrides={overrides}
          defaults={defaults}
          onChange={setOverrides}
          whatIfSavingMonthly={displayResult.savingMonthly}
          originalSavingMonthly={result.savingMonthly}
        />

        <div className="flex flex-wrap items-center gap-3">
          <AssumptionsDrawer result={displayResult} />
          <p className="text-sm text-muted">
            Prices, tiers and every assumption — sourced and dated.
          </p>
        </div>

        <CtaSection result={result} reportId={reportId} />

        <ShareBar result={result} reportId={reportId} lines={lines} />
      </div>
    </div>
  );
}
