import * as React from "react";

import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * The signature surface: an audited receipt. Hairline border, perforated
 * top/bottom edges, dotted leaders between label and price.
 */
export function ReceiptCard({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  // A labelled receipt is a landmark region; an unlabelled one is a plain box.
  // (aria-label on a generic div is prohibited by ARIA.)
  const Tag = props["aria-label"] || props["aria-labelledby"] ? "section" : "div";
  return (
    <Tag className={cn("rounded-card border border-line bg-card text-ink", className)} {...props}>
      <div aria-hidden className="receipt-edge h-2 border-b border-line bg-paper" />
      <div className="p-5">{children}</div>
      <div aria-hidden className="receipt-edge h-2 rotate-180 border-b border-line bg-paper" />
    </Tag>
  );
}

export interface ReceiptRowProps {
  label: React.ReactNode;
  /** Current (old) amount — shown struck through in vermilion. */
  oldValue?: number;
  /** New amount — lime highlight. */
  value?: number;
  /** Pre-formatted value override (e.g. percentages). */
  valueText?: string;
  emphasis?: boolean;
  className?: string;
}

export function ReceiptRow({
  label,
  oldValue,
  value,
  valueText,
  emphasis = false,
  className,
}: ReceiptRowProps) {
  return (
    <div
      className={cn(
        "flex items-baseline py-1.5 text-sm",
        emphasis && "border-t border-line pt-3 text-base font-semibold",
        className,
      )}
    >
      <span className="shrink-0">{label}</span>
      <span aria-hidden className="leader" />
      {oldValue !== undefined && (
        <span className="money mr-2 font-semibold text-vermilion line-through decoration-2">
          {formatMoney(oldValue)}
        </span>
      )}
      <span
        className={cn(
          "money shrink-0",
          value !== undefined && oldValue !== undefined && "bg-lime px-1 text-on-lime",
        )}
      >
        {valueText ?? (value !== undefined ? formatMoney(value) : "")}
      </span>
    </div>
  );
}
