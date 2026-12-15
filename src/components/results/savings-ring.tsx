"use client";

import * as React from "react";

import { formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

import { useCountUp } from "./count-up";

/**
 * Savings-percentage ring: an SVG arc that sweeps to the saving share,
 * with the percentage counted up in the middle. Lime stroke on a hairline
 * track; the number carries the meaning, never colour alone.
 */
export function SavingsRing({
  percent,
  className,
}: {
  /** 0–100 */
  percent: number;
  className?: string;
}) {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0));
  const animated = useCountUp(clamped, 700);

  const size = 132;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = (animated / 100) * circumference;

  return (
    <div
      className={cn("relative shrink-0", className)}
      role="img"
      aria-label={`You could save ${formatPercent(clamped)} of your current monthly spend`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--line)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--lime)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div aria-hidden className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="money text-2xl font-semibold text-green">{formatPercent(animated)}</span>
        <span className="text-xs font-medium uppercase tracking-widest text-muted">saved</span>
      </div>
    </div>
  );
}
