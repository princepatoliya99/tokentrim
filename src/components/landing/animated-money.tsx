"use client";

import * as React from "react";

import { formatMoney, formatMoneyWhole } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface AnimatedMoneyProps {
  value: number;
  /** Whole dollars for headline figures, cents for receipt rows. */
  whole?: boolean;
  className?: string;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Count-up money figure. Tweens between values with requestAnimationFrame
 * (no animation library in the landing bundle); jumps instantly when the
 * user prefers reduced motion. The exact value is exposed to assistive
 * tech as visually-hidden text; the ticking digits are aria-hidden so
 * screen readers are not spammed mid-animation.
 */
export function AnimatedMoney({ value, whole = false, className }: AnimatedMoneyProps) {
  const format = whole ? formatMoneyWhole : formatMoney;
  // First paint (incl. SSR) shows the real computed value — no $0.00 flash.
  // Count-up animation only runs when the value later changes (slider/model).
  const [display, setDisplay] = React.useState(value);
  const previous = React.useRef(value);

  React.useEffect(() => {
    const from = previous.current;
    previous.current = value;
    if (from === value || prefersReducedMotion()) {
      setDisplay(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const duration = 450;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      setDisplay(from + (value - from) * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span className={cn("money", className)}>
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden>{format(display)}</span>
    </span>
  );
}
