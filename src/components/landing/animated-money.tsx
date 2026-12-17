"use client";

import { animate, useReducedMotion } from "motion/react";
import * as React from "react";

import { formatMoney, formatMoneyWhole } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface AnimatedMoneyProps {
  value: number;
  /** Whole dollars for headline figures, cents for receipt rows. */
  whole?: boolean;
  className?: string;
}

/**
 * Count-up / odometer money figure. Tweens between values with motion;
 * jumps instantly when the user prefers reduced motion. The exact value
 * is exposed to assistive tech via aria-label; the ticking digits are
 * aria-hidden so screen readers are not spammed mid-animation.
 */
export function AnimatedMoney({ value, whole = false, className }: AnimatedMoneyProps) {
  const reduceMotion = useReducedMotion();
  const format = whole ? formatMoneyWhole : formatMoney;
  // First paint (incl. SSR) shows the real computed value — no $0.00 flash.
  // Count-up animation only runs when the value later changes (slider/model).
  const [display, setDisplay] = React.useState(value);
  const previous = React.useRef(value);

  React.useEffect(() => {
    if (reduceMotion) {
      previous.current = value;
      return;
    }
    const controls = animate(previous.current, value, {
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(latest),
      onComplete: () => {
        previous.current = value;
      },
    });
    return () => {
      previous.current = value;
      controls.stop();
    };
  }, [value, reduceMotion]);

  return (
    <span className={cn("money", className)} aria-label={format(value)}>
      <span aria-hidden>{format(reduceMotion ? value : display)}</span>
    </span>
  );
}
