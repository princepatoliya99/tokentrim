"use client";

/**
 * Live hero receipt. Not a screenshot and not hard-coded numbers: every
 * figure comes from the real engine (calculateLine) pricing a
 * representative support-chat line on the selected model at the selected
 * volume. Drag the log slider, change the model, watch the audit move.
 */

import * as React from "react";

import { AnimatedMoney } from "@/components/landing/animated-money";
import { Badge } from "@/components/ui/badge";
import { ReceiptCard } from "@/components/ui/receipt";
import { MODELS, PRICE_SNAPSHOT_DATE, PROVIDERS, getModel } from "@/lib/data/models";
import { calculateLine } from "@/lib/engine";
import { formatCompact, formatMoney, formatPercent } from "@/lib/format";
import type { LeverId, WorkloadLineInput } from "@/lib/types";
import { cn } from "@/lib/utils";

const MIN_LOG = 3; // 1k requests/month
const MAX_LOG = Math.log10(50_000_000); // 50M requests/month

const LEVER_LABELS: Record<LeverId, string> = {
  downgrade: "Cheaper model, same quality bar",
  routing: "Route easy requests to a small model",
  caching: "Prompt caching on the repeated prefix",
  batch: "Batch pricing",
  committed: "Meterline committed capacity (extra)",
};

/** Round to 3 significant figures so the volume reads like a human number. */
function roundVolume(value: number): number {
  if (value <= 0) return 0;
  const digits = Math.floor(Math.log10(value));
  const factor = 10 ** Math.max(0, digits - 2);
  return Math.round(value / factor) * factor;
}

export function LiveReceiptWidget() {
  const [logVolume, setLogVolume] = React.useState(Math.log10(40_000));
  const [modelId, setModelId] = React.useState("claude-opus-5-5");

  const requests = roundVolume(10 ** logVolume);
  const model = getModel(modelId) ?? MODELS[0];

  const line: WorkloadLineInput = React.useMemo(
    () => ({
      id: "hero-widget",
      label: "Customer support chat",
      modelId: model?.id ?? "claude-opus-5-5",
      requestsPerMonth: requests,
      avgInputTokens: 1_500,
      avgOutputTokens: 450,
      taskType: "chat",
      quality: "good-enough",
      prefixPercent: 70,
      batchablePercent: 0,
    }),
    [model, requests],
  );

  const result = React.useMemo(() => calculateLine(line), [line]);
  const selfServeSaving = result.currentMonthly - result.selfServeMonthly;
  const selfServePercent =
    result.currentMonthly > 0 ? (selfServeSaving / result.currentMonthly) * 100 : 0;
  const appliedLevers = result.levers.filter(
    (lever) => lever.applied && lever.savingMonthly > 0.005,
  );

  return (
    <ReceiptCard aria-label="Live illustrative audit receipt">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-xs uppercase tracking-widest text-muted">
          Live audit · illustrative
        </p>
        <Badge variant="savings">Real engine, real prices</Badge>
      </div>
      <h2 className="mt-2 font-display text-2xl leading-tight">One support chatbot, audited</h2>

      <div className="mt-5 grid gap-4">
        <div>
          <label htmlFor="hero-model" className="text-sm font-medium">
            Model you run today
          </label>
          <select
            id="hero-model"
            value={modelId}
            onChange={(event) => setModelId(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-control border border-line bg-card px-3 text-base text-ink"
          >
            {PROVIDERS.map((provider) => (
              <optgroup key={provider.id} label={provider.label}>
                {MODELS.filter((m) => m.provider === provider.id).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} — ${m.inputPer1M}/1M in · ${m.outputPer1M}/1M out
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="hero-volume" className="text-sm font-medium">
              Requests per month
            </label>
            <span className="money text-base font-semibold" aria-hidden>
              {formatCompact(requests)}
            </span>
          </div>
          {/* Native range: keyboard-operable, no slider library in bundle. */}
          <input
            id="hero-volume"
            type="range"
            aria-label={`Requests per month: ${requests.toLocaleString("en-US")}`}
            min={MIN_LOG}
            max={MAX_LOG}
            step={0.01}
            value={logVolume}
            onChange={(event) => setLogVolume(Number(event.target.value))}
            className="hero-range min-h-11 w-full"
          />
          <div aria-hidden className="flex justify-between font-mono text-xs text-muted">
            <span>1K</span>
            <span>100K</span>
            <span>1M</span>
            <span>50M</span>
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-dashed border-line pt-4" aria-live="off">
        <div className="flex items-baseline py-1.5 text-base">
          <span>You pay today</span>
          <span aria-hidden className="leader" />
          <AnimatedMoney
            value={result.currentMonthly}
            className="font-semibold text-vermilion line-through decoration-2"
          />
          <span className="ml-1 text-sm text-muted">/mo</span>
        </div>

        {appliedLevers.length > 0 ? (
          appliedLevers.map((lever) => (
            <div key={lever.lever} className="flex items-baseline py-1 text-sm text-muted">
              <span>{LEVER_LABELS[lever.lever]}</span>
              <span aria-hidden className="leader" />
              <span className="money text-green">−{formatMoney(lever.savingMonthly)}</span>
            </div>
          ))
        ) : (
          <p className="py-1 text-sm text-muted">
            Already lean — no lever beats this setup at this volume.
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-baseline gap-x-2 border-t border-line pt-3 text-base font-semibold">
          <span>You could pay</span>
          <span aria-hidden className="leader" />
          <AnimatedMoney value={result.selfServeMonthly} className="bg-lime px-1 text-on-lime" />
          <span className="text-sm font-normal text-muted">/mo</span>
          {selfServePercent >= 0.1 && (
            <Badge variant="savings">save {formatPercent(selfServePercent)}</Badge>
          )}
        </div>
        <p className="mt-2 text-sm text-muted">
          Recommended: <span className="font-medium text-ink">{result.recommendedLabel}</span>
        </p>
      </div>

      <p className={cn("mt-4 text-xs leading-relaxed text-muted")}>
        Illustrative line: support chat, 1,500 input + 450 output tokens per request, 70% repeated
        prefix, &ldquo;good enough&rdquo; quality bar. Headline saving uses self-serve levers only —
        committed capacity is shown separately in a full report. Prices checked{" "}
        {PRICE_SNAPSHOT_DATE} against official provider pages.
      </p>
    </ReceiptCard>
  );
}
