"use client";

/**
 * Recharts waterfall, loaded lazily via next/dynamic from
 * waterfall-chart.tsx so the chart library never blocks the report's
 * first paint (the data table renders immediately either way).
 */
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatMoney, formatMoneyCompact } from "@/lib/format";

import type { WaterfallStep } from "./waterfall-steps";

const FILLS: Record<WaterfallStep["kind"], string> = {
  current: "var(--vermilion)",
  saving: "var(--lime)",
  committed: "var(--green)",
  optimised: "var(--ink)",
};

function WaterfallTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: WaterfallStep }[];
}) {
  if (!active || !payload?.[0]) return null;
  const step = payload[0].payload;
  return (
    <div className="rounded-control border border-line bg-card px-3 py-2 text-sm text-ink shadow-md">
      <p className="font-medium">{step.label}</p>
      {step.saving > 0 ? (
        <p className="money text-green">−{formatMoney(step.saving)}/month</p>
      ) : null}
      <p className="money text-muted">{formatMoney(step.totalAfter)}/month after this step</p>
    </div>
  );
}

export default function WaterfallChartInner({ steps }: { steps: WaterfallStep[] }) {
  return (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={steps} margin={{ top: 12, right: 12, bottom: 4, left: 4 }}>
        <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="label"
          interval={0}
          tick={{ fill: "var(--muted)", fontSize: 12 }}
          axisLine={{ stroke: "var(--line)" }}
          tickLine={false}
        />
        <YAxis
          tickFormatter={(value: number) => formatMoneyCompact(value)}
          tick={{ fill: "var(--muted)", fontSize: 12 }}
          axisLine={false}
          tickLine={false}
          width={64}
        />
        <Tooltip content={<WaterfallTooltip />} cursor={{ fill: "var(--line)", opacity: 0.35 }} />
        {/* Invisible base lifts each saving bar to its floating position. */}
        <Bar dataKey="base" stackId="waterfall" fill="transparent" isAnimationActive={false} />
        <Bar dataKey="delta" stackId="waterfall" radius={[4, 4, 0, 0]} isAnimationActive={false}>
          {steps.map((step) => (
            <Cell
              key={step.key}
              fill={FILLS[step.kind]}
              stroke={step.kind === "saving" ? "var(--ink)" : "none"}
              strokeOpacity={0.25}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
