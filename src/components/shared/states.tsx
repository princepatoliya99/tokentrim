import * as React from "react";

import { ReceiptCard } from "@/components/ui/receipt";
import { cn } from "@/lib/utils";

/**
 * Shared empty / error / loading states, all in the receipt voice:
 * an honest line item, never a spinner-only void.
 */

export interface EmptyStateProps {
  title: string;
  description: string;
  /** Kicker above the title, e.g. "No audit yet". */
  eyebrow?: string;
  children?: React.ReactNode;
  className?: string;
}

export function EmptyState({ title, description, eyebrow, children, className }: EmptyStateProps) {
  return (
    <ReceiptCard className={cn("mx-auto w-full max-w-xl", className)}>
      {eyebrow ? (
        <p className="font-mono text-xs uppercase tracking-widest text-muted">{eyebrow}</p>
      ) : null}
      <h2 className="mt-2 font-display text-3xl leading-tight">{title}</h2>
      <p className="mt-3 text-muted">{description}</p>
      {children ? <div className="mt-6 flex flex-wrap gap-3">{children}</div> : null}
    </ReceiptCard>
  );
}

export interface ErrorStateProps {
  title?: string;
  description: string;
  children?: React.ReactNode;
  className?: string;
}

export function ErrorState({
  title = "Something didn't add up.",
  description,
  children,
  className,
}: ErrorStateProps) {
  return (
    <ReceiptCard className={cn("mx-auto w-full max-w-xl", className)}>
      <p className="font-mono text-xs uppercase tracking-widest text-muted">Error</p>
      <h2 className="mt-2 font-display text-3xl leading-tight">{title}</h2>
      <p role="alert" className="mt-3 text-muted">
        {description}
      </p>
      {children ? <div className="mt-6 flex flex-wrap gap-3">{children}</div> : null}
    </ReceiptCard>
  );
}

/** Receipt-shaped skeleton while a report loads. Decorative; labelled for AT. */
export function ReceiptSkeleton({ label = "Loading your audit" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="mx-auto w-full max-w-xl">
      <ReceiptCard aria-hidden>
        <div className="h-3 w-32 animate-pulse rounded-control bg-line" />
        <div className="mt-4 h-9 w-3/4 animate-pulse rounded-control bg-line" />
        <div className="mt-6 space-y-3">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="flex items-center gap-3">
              <div className="h-3 w-28 animate-pulse rounded-control bg-line" />
              <span className="leader" />
              <div className="h-3 w-20 animate-pulse rounded-control bg-line" />
            </div>
          ))}
        </div>
        <div className="mt-6 h-11 w-44 animate-pulse rounded-control bg-line" />
      </ReceiptCard>
      <span className="sr-only">{label}…</span>
    </div>
  );
}
