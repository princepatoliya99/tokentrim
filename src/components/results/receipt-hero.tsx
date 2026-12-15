"use client";

import { ReceiptText } from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { ReceiptRow } from "@/components/ui/receipt";
import { formatMoney, formatPercent } from "@/lib/format";
import type { ReportResult } from "@/lib/types";
import { cn } from "@/lib/utils";

import { CountUp, usePrefersReducedMotion } from "./count-up";
import { SavingsRing } from "./savings-ring";

/**
 * The opening moment: the audited receipt "prints" — rows reveal top to
 * bottom inside 800ms, giant serif figures count up. Clicking (or the Skip
 * button) finishes instantly; prefers-reduced-motion skips the print
 * entirely. Content is always in the DOM, so nothing is hidden from
 * assistive tech while it animates.
 */

const PRINT_MS = 800;

const LEVER_LABELS: Record<string, string> = {
  downgrade: "Model downgrade",
  routing: "Easy-traffic routing",
  caching: "Prompt caching",
  batch: "Batch pricing",
  committed: "Meterline committed capacity",
};

export function ReceiptHero({
  result,
  whatIfActive,
}: {
  result: ReportResult;
  whatIfActive?: boolean;
}) {
  const [done, setDone] = React.useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const printed = done || reducedMotion;
  const setPrinted = () => setDone(true);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDone(true), PRINT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const leverRows = (Object.entries(result.leverTotals) as [string, number][]).filter(
    ([, saving]) => saving > 0.005,
  );

  return (
    <section aria-labelledby="report-heading">
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-mono text-xs uppercase tracking-widest text-muted">
          TokenTrim audit · itemised receipt
        </p>
        {whatIfActive ? <Badge variant="inferred">What-if — not saved</Badge> : null}
        {!printed ? (
          <button
            type="button"
            onClick={() => setPrinted()}
            className="ml-auto flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm font-medium text-muted hover:text-ink"
          >
            <ReceiptText className="size-4" aria-hidden />
            Skip printing
          </button>
        ) : null}
      </div>

      <h1
        id="report-heading"
        className="mt-2 font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl"
      >
        Your LLM bill, audited.
      </h1>

      <div
        onClick={() => setPrinted()}
        className={cn(
          "mt-6 overflow-hidden rounded-card border border-line bg-card transition-[clip-path] duration-700 ease-out",
          printed ? "[clip-path:inset(0_0_0_0)]" : "[clip-path:inset(0_0_55%_0)]",
        )}
      >
        <div aria-hidden className="receipt-edge h-2 border-b border-line bg-paper" />
        <div className="p-5 sm:p-8">
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto]">
            <dl className="grid gap-6 sm:grid-cols-3">
              <div>
                <dt className="text-sm font-medium text-muted">You pay today</dt>
                <dd className="mt-1 font-display text-4xl leading-none text-vermilion line-through decoration-[3px] sm:text-[2.6rem]">
                  <CountUp value={result.currentMonthly} />
                </dd>
                <dd className="mt-1 text-sm text-muted">per month, list price</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted">You could pay</dt>
                <dd className="mt-1 font-display text-4xl leading-none sm:text-[2.6rem]">
                  <span className="bg-lime px-1.5 text-on-lime">
                    <CountUp value={result.optimisedMonthly} />
                  </span>
                </dd>
                <dd className="mt-1 text-sm text-muted">
                  per month, optimised
                  {result.selfServeMonthly > result.optimisedMonthly + 0.005
                    ? ` (${formatMoney(result.selfServeMonthly)} self-serve, before committed capacity)`
                    : ""}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted">Annual saving</dt>
                <dd className="mt-1 font-display text-5xl font-semibold leading-none text-green sm:text-6xl">
                  <CountUp value={result.annualSaving} />
                </dd>
                <dd className="mt-1 text-sm text-muted">
                  {formatMoney(result.savingMonthly)}/month · {formatPercent(result.savingPercent)}{" "}
                  of today&apos;s bill
                </dd>
              </div>
            </dl>
            <SavingsRing percent={result.savingPercent} className="mx-auto" />
          </div>

          <div className="mt-8 border-t border-line pt-4">
            <ReceiptRow label="You pay today" value={result.currentMonthly} />
            {leverRows.map(([lever, saving]) => (
              <ReceiptRow
                key={lever}
                label={LEVER_LABELS[lever] ?? lever}
                valueText={`−${formatMoney(saving)}`}
              />
            ))}
            <ReceiptRow
              label="You could pay"
              oldValue={result.currentMonthly}
              value={result.optimisedMonthly}
              emphasis
            />
          </div>
          <p className="mt-4 text-xs text-muted">
            Every lever is itemised below with its reasoning and price sources. Committed capacity
            is shown separately — the self-serve saving does not depend on it.
          </p>
        </div>
        <div aria-hidden className="receipt-edge h-2 rotate-180 border-b border-line bg-paper" />
      </div>
    </section>
  );
}
