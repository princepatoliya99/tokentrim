"use client";

import { ArrowRight, ChevronDown, ExternalLink, TriangleAlert } from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { TASK_LABELS } from "@/lib/engine";
import { formatCompact, formatMoney, formatPercent } from "@/lib/format";
import type { LeverId, LineResult } from "@/lib/types";
import { cn } from "@/lib/utils";

const LEVER_LABELS: Record<LeverId, string> = {
  downgrade: "Downgrade",
  routing: "Routing",
  caching: "Caching",
  batch: "Batch",
  committed: "Committed capacity",
};

const QUALITY_LABELS: Record<LineResult["line"]["quality"], string> = {
  "must-stay-frontier": "Must stay frontier",
  "good-enough": "Good enough",
  "cheapest-that-works": "Cheapest that works",
};

/**
 * One workload line, audited: before (struck, vermilion) → after (lime),
 * the reason in plain English, an expandable lever-by-lever trace, and the
 * top-3 tier-qualifying alternatives with their tradeoffs and tier sources.
 */
export function LineCard({ lineResult }: { lineResult: LineResult }) {
  const [traceOpen, setTraceOpen] = React.useState(false);
  const traceId = React.useId();
  const { line } = lineResult;
  const changed = lineResult.recommendedLabel !== lineResult.currentModel.name;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl leading-tight">{line.label}</h3>
            <p className="mt-1 text-sm text-muted">
              {formatCompact(line.requestsPerMonth)} requests/mo ·{" "}
              {formatCompact(line.avgInputTokens)} in / {formatCompact(line.avgOutputTokens)} out
              tokens · {TASK_LABELS[line.taskType]}
            </p>
          </div>
          {lineResult.savingMonthly > 0.005 ? (
            <Badge variant="savings" className="text-sm">
              Saves {formatMoney(lineResult.savingMonthly)}/mo (
              {formatPercent(lineResult.savingPercent)})
            </Badge>
          ) : (
            <Badge variant="neutral" className="text-sm">
              Already efficient
            </Badge>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge variant="neutral">{QUALITY_LABELS[line.quality]}</Badge>
          <Badge variant="neutral">Repeated prefix {formatPercent(line.prefixPercent)}</Badge>
          <Badge variant="neutral">Batchable {formatPercent(line.batchablePercent)}</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div>
            <p className="text-sm text-muted">{lineResult.currentModel.name} today</p>
            <p className="money text-xl font-semibold text-vermilion line-through decoration-2">
              {formatMoney(lineResult.currentMonthly)}
              <span className="text-sm font-normal no-underline">/mo</span>
            </p>
          </div>
          <ArrowRight className="size-5 shrink-0 text-muted" aria-hidden />
          <div>
            <p className="text-sm text-muted">
              {changed ? lineResult.recommendedLabel : `${lineResult.recommendedLabel} (keep)`}
            </p>
            <p className="money text-xl font-semibold">
              <span className="bg-lime px-1.5 text-on-lime">
                {formatMoney(lineResult.optimisedMonthly)}
              </span>
              <span className="text-sm font-normal text-muted">/mo optimised</span>
            </p>
          </div>
          {lineResult.selfServeMonthly > lineResult.optimisedMonthly + 0.005 ? (
            <p className="text-sm text-muted">
              {formatMoney(lineResult.selfServeMonthly)}/mo self-serve, before committed capacity
            </p>
          ) : null}
        </div>

        <p className="leading-relaxed">{lineResult.reason}</p>

        {lineResult.warnings.length > 0 ? (
          <ul className="space-y-1.5">
            {lineResult.warnings.map((warning) => (
              <li key={warning} className="flex gap-2 text-sm text-muted">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>{warning}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <div>
          <button
            type="button"
            aria-expanded={traceOpen}
            aria-controls={traceId}
            onClick={() => setTraceOpen((open) => !open)}
            className="flex min-h-11 items-center gap-1.5 rounded-control px-2 text-sm font-medium text-ink hover:bg-line/50"
          >
            <ChevronDown
              className={cn("size-4 transition-transform", traceOpen && "rotate-180")}
              aria-hidden
            />
            {traceOpen ? "Hide" : "Show"} lever-by-lever trace
          </button>
          {traceOpen ? (
            <div id={traceId} className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[44rem] text-left text-sm">
                <caption className="sr-only">
                  How each lever changes the monthly cost of {line.label}, in order
                </caption>
                <thead>
                  <tr className="border-b border-line text-muted">
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Lever
                    </th>
                    <th scope="col" className="py-2 pr-3 text-right font-medium">
                      Before
                    </th>
                    <th scope="col" className="py-2 pr-3 text-right font-medium">
                      After
                    </th>
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Model
                    </th>
                    <th scope="col" className="py-2 font-medium">
                      Reason
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lineResult.levers.map((trace) => (
                    <tr
                      key={trace.lever}
                      className={cn(
                        "border-b border-line/60 align-top last:border-0",
                        !trace.applied && "text-muted",
                      )}
                    >
                      <th scope="row" className="py-2.5 pr-3 font-medium">
                        {LEVER_LABELS[trace.lever]}
                        {!trace.applied ? (
                          <span className="block text-xs font-normal">not applied</span>
                        ) : null}
                      </th>
                      <td className="money py-2.5 pr-3 text-right">
                        {formatMoney(trace.beforeMonthly)}
                      </td>
                      <td className="money py-2.5 pr-3 text-right">
                        {formatMoney(trace.afterMonthly)}
                        {trace.applied && trace.savingMonthly > 0.005 ? (
                          <span className="block text-xs text-green">
                            −{formatMoney(trace.savingMonthly)}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-2.5 pr-3">{trace.modelLabel ?? "—"}</td>
                      <td className="py-2.5 leading-relaxed">{trace.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>

        {lineResult.topOptions.length > 0 ? (
          <div>
            <h4 className="font-display text-lg">Cheapest models that meet your quality bar</h4>
            <p className="mt-1 text-sm text-muted">
              Estimated monthly cost on this line&apos;s volumes, including caching/batch where they
              apply — before routing and committed capacity.
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <caption className="sr-only">
                  Top {lineResult.topOptions.length} qualifying models for {line.label}
                </caption>
                <thead>
                  <tr className="border-b border-line text-muted">
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Model
                    </th>
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Tier
                    </th>
                    <th scope="col" className="py-2 pr-3 text-right font-medium">
                      Est. /mo
                    </th>
                    <th scope="col" className="py-2 pr-3 text-right font-medium">
                      Price /1M tokens
                    </th>
                    <th scope="col" className="py-2 font-medium">
                      Tradeoff
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lineResult.topOptions.map((option) => (
                    <tr
                      key={option.model.id}
                      className="border-b border-line/60 align-top last:border-0"
                    >
                      <th scope="row" className="py-2.5 pr-3 font-medium">
                        {option.model.name}
                        <span className="block text-xs font-normal text-muted">
                          {option.model.providerLabel}
                          {option.model.id === line.modelId ? " · your current model" : ""}
                        </span>
                      </th>
                      <td className="py-2.5 pr-3">
                        <Badge variant="tier">{option.tier}</Badge>
                      </td>
                      <td className="money py-2.5 pr-3 text-right">
                        {formatMoney(option.estimatedMonthly)}
                      </td>
                      <td className="money py-2.5 pr-3 text-right">
                        {formatMoney(option.model.inputPer1M)} in
                        <span className="block text-muted">
                          {formatMoney(option.model.outputPer1M)} out
                        </span>
                      </td>
                      <td className="py-2.5 leading-relaxed">
                        {option.tradeoff}{" "}
                        <a
                          href={option.whyTierUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-green underline decoration-dotted underline-offset-2"
                        >
                          Why this tier?
                          <ExternalLink className="size-3.5" aria-hidden />
                          <span className="sr-only">
                            (tier source for {option.model.name}, opens in a new tab)
                          </span>
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
