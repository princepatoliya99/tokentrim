import type * as React from "react";

import { cn } from "@/lib/utils";

/** Section heading + CSS-only reveal helpers (server components). */
export function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  // Server-rendered fade-up (CSS only): no IntersectionObserver hydration
  // cost below the hero. Reduced-motion users get no animation via globals.
  return <div className={cn("motion-safe:animate-[reveal_0.5s_ease-out_both]", className)}>{children}</div>;
}

export function RevealItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={className}>{children}</div>;
}

export function SectionHeading({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
}) {
  return (
    <div className="max-w-2xl">
      <p className="font-mono text-xs uppercase tracking-widest text-green">{eyebrow}</p>
      <h2 className="mt-2 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
        {title}
      </h2>
      {intro && <p className="mt-3 text-lg text-muted">{intro}</p>}
    </div>
  );
}

