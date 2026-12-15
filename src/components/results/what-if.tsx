"use client";

import { RotateCcw, SlidersHorizontal } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { formatMoney, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface WhatIfOverrides {
  routingEasyShareOverride: number | null;
  batchableOverride: number | null;
  prefixOverride: number | null;
}

export const NO_OVERRIDES: WhatIfOverrides = {
  routingEasyShareOverride: null,
  batchableOverride: null,
  prefixOverride: null,
};

export function hasOverrides(overrides: WhatIfOverrides): boolean {
  return Object.values(overrides).some((value) => value !== null);
}

interface WhatIfPanelProps {
  overrides: WhatIfOverrides;
  /** Slider resting positions before a slider is touched (line averages). */
  defaults: { routing: number; batchable: number; prefix: number };
  onChange: (overrides: WhatIfOverrides) => void;
  /** Saving under the current what-if, and the saved report's saving. */
  whatIfSavingMonthly: number;
  originalSavingMonthly: number;
}

/**
 * What-if sliders. Moving one applies that single value to every line and
 * recomputes the whole report instantly (engine EngineOptions overrides).
 * Clearly labelled as not saved — the shared report never changes.
 */
export function WhatIfPanel({
  overrides,
  defaults,
  onChange,
  whatIfSavingMonthly,
  originalSavingMonthly,
}: WhatIfPanelProps) {
  const active = hasOverrides(overrides);
  const delta = whatIfSavingMonthly - originalSavingMonthly;

  const sliders: {
    key: keyof WhatIfOverrides;
    label: string;
    help: string;
    value: number;
    changed: boolean;
  }[] = [
    {
      key: "routingEasyShareOverride",
      label: "Easy traffic routed to a small model",
      help: "Share of requests simple enough for a lightweight model. Defaults vary by task type.",
      value: overrides.routingEasyShareOverride ?? defaults.routing,
      changed: overrides.routingEasyShareOverride !== null,
    },
    {
      key: "batchableOverride",
      label: "Batchable traffic",
      help: "Share of requests that can wait up to 24 hours for batch pricing. Defaults come from your lines.",
      value: overrides.batchableOverride ?? defaults.batchable,
      changed: overrides.batchableOverride !== null,
    },
    {
      key: "prefixOverride",
      label: "Repeated prefix (cacheable)",
      help: "Share of input tokens repeated on every request, e.g. a system prompt. Defaults come from your lines.",
      value: overrides.prefixOverride ?? defaults.prefix,
      changed: overrides.prefixOverride !== null,
    },
  ];

  return (
    <Card className={cn(active && "border-green")}>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <SlidersHorizontal className="size-5" aria-hidden />
              What if…?
            </CardTitle>
            <p className="mt-1 text-sm text-muted">
              Drag a slider and the whole receipt recomputes instantly. What-if changes are never
              saved to this report.
            </p>
          </div>
          {active ? (
            <div className="flex items-center gap-2">
              <Badge variant="inferred">What-if — not saved</Badge>
              <Button variant="outline" size="sm" onClick={() => onChange(NO_OVERRIDES)}>
                <RotateCcw aria-hidden /> Reset
              </Button>
            </div>
          ) : null}
        </div>
        {active ? (
          <p role="status" className="mt-2 text-sm">
            Saving under this what-if:{" "}
            <span className="money font-semibold text-green">
              {formatMoney(whatIfSavingMonthly)}/mo
            </span>{" "}
            <span className="text-muted">
              ({delta >= 0 ? "+" : "−"}
              {formatMoney(Math.abs(delta))} vs the saved report)
            </span>
          </p>
        ) : null}
      </CardHeader>
      <CardContent className="grid gap-6 md:grid-cols-3">
        {sliders.map((slider) => (
          <div
            key={slider.key}
            className={cn(
              "rounded-card border border-line p-4",
              slider.changed && "border-green bg-lime/10",
            )}
          >
            <div className="flex items-baseline justify-between gap-2">
              <Label htmlFor={`whatif-${slider.key}`}>{slider.label}</Label>
              <span className="money text-lg font-semibold">{formatPercent(slider.value)}</span>
            </div>
            <Slider
              id={`whatif-${slider.key}`}
              aria-label={slider.label}
              min={0}
              max={100}
              step={1}
              value={[slider.value]}
              onValueChange={([value]) => {
                if (value !== undefined) onChange({ ...overrides, [slider.key]: value });
              }}
            />
            <p className="text-sm text-muted">{slider.help}</p>
            {slider.changed ? (
              <p className="mt-1 text-xs font-medium text-green">Changed — applies to every line</p>
            ) : null}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
