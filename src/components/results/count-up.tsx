"use client";

import * as React from "react";

import { formatMoney, formatMoneyWhole, formatPercent } from "@/lib/format";

export type CountUpFormat = "money" | "money-whole" | "percent";

const FORMATTERS: Record<CountUpFormat, (value: number) => string> = {
  money: formatMoney,
  "money-whole": formatMoneyWhole,
  percent: formatPercent,
};

function subscribeReducedMotion(listener: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

/** Live prefers-reduced-motion, SSR-safe (false on the server). */
export function usePrefersReducedMotion(): boolean {
  return React.useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/**
 * Animates a number from 0 to `value` over ~700ms with an ease-out curve.
 * Instant under prefers-reduced-motion. When `value` changes later (what-if
 * sliders) it tweens from the previous value, quickly, so digits track the
 * slider without lagging behind it.
 */
export function useCountUp(value: number, durationMs = 700): number {
  const [display, setDisplay] = React.useState(0);
  const fromRef = React.useRef(0);
  const firstRef = React.useRef(true);
  const reducedMotion = usePrefersReducedMotion();
  const instant = reducedMotion || durationMs <= 0;

  React.useEffect(() => {
    if (instant) {
      fromRef.current = value;
      firstRef.current = false;
      return;
    }
    const from = fromRef.current;
    const duration = firstRef.current ? durationMs : Math.min(durationMs, 250);
    firstRef.current = false;
    if (from === value) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = from + (value - from) * eased;
      fromRef.current = current;
      setDisplay(current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs, instant]);

  return instant ? value : display;
}

export interface CountUpProps {
  value: number;
  format?: CountUpFormat;
  durationMs?: number;
  className?: string;
}

/**
 * Count-up figure. The animated text is aria-hidden; the final value is
 * exposed to assistive tech so screen readers never hear intermediate sums.
 */
export function CountUp({ value, format = "money-whole", durationMs, className }: CountUpProps) {
  const display = useCountUp(value, durationMs);
  const formatter = FORMATTERS[format];
  return (
    <span className={className}>
      <span aria-hidden>{formatter(display)}</span>
      <span className="sr-only">{formatter(value)}</span>
    </span>
  );
}
