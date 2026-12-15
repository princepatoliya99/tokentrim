"use client";

import { ChartColumn, Table2 } from "lucide-react";
import dynamic from "next/dynamic";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ReceiptSkeleton } from "@/components/shared/states";
import { formatMoney } from "@/lib/format";
import type { ReportResult } from "@/lib/types";

import { buildWaterfallSteps } from "./waterfall-steps";

/** Recharts is heavy; it loads only when this section mounts, client-side. */
const WaterfallChartInner = dynamic(() => import("./waterfall-chart-inner"), {
  ssr: false,
  loading: () => <ReceiptSkeleton label="Loading savings chart" />,
});

/**
 * Where the saving comes from, lever by lever, in engine order.
 * The chart always has an accessible data-table twin (toggle), and the
 * table is the default for anyone who prefers numbers to bars.
 */
export function WaterfallChart({ result }: { result: ReportResult }) {
  const [view, setView] = React.useState<"chart" | "table">("chart");
  const steps = React.useMemo(() => buildWaterfallSteps(result), [result]);

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>Where the saving comes from</CardTitle>
          <p className="mt-1 text-sm text-muted">
            Each lever acts on what the previous one left, in order. Committed capacity is last and
            separate.
          </p>
        </div>
        <div className="flex gap-2" role="group" aria-label="Chart or data table">
          <Button
            variant={view === "chart" ? "ink" : "outline"}
            size="sm"
            aria-pressed={view === "chart"}
            onClick={() => setView("chart")}
          >
            <ChartColumn aria-hidden /> Chart
          </Button>
          <Button
            variant={view === "table" ? "ink" : "outline"}
            size="sm"
            aria-pressed={view === "table"}
            onClick={() => setView("table")}
          >
            <Table2 aria-hidden /> Data table
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {view === "chart" ? (
          <div
            role="img"
            aria-label={`Waterfall chart: ${formatMoney(result.currentMonthly)} per month today, ${formatMoney(result.optimisedMonthly)} optimised. Switch to the data table for exact figures per lever.`}
          >
            <WaterfallChartInner steps={steps} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <caption className="sr-only">
                Monthly cost after each optimisation lever, in order
              </caption>
              <thead>
                <tr className="border-b border-line text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Step
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Saving
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Monthly cost after
                  </th>
                </tr>
              </thead>
              <tbody>
                {steps.map((step) => (
                  <tr key={step.key} className="border-b border-line/60 last:border-0">
                    <th scope="row" className="py-2.5 pr-4 font-medium">
                      {step.label}
                    </th>
                    <td className="money py-2.5 pr-4 text-right">
                      {step.saving > 0 ? (
                        <span className="text-green">−{formatMoney(step.saving)}</span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="money py-2.5 text-right">{formatMoney(step.totalAfter)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
