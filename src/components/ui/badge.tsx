import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-control border px-2 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        neutral: "border-line bg-card text-muted",
        /** Savings: lime fill + dark text — never lime text on paper. */
        savings: "border-ink/20 bg-lime text-on-lime",
        /** AI-guessed field. Dotted underline is the non-colour cue. */
        inferred:
          "border-dashed border-muted bg-transparent text-muted underline decoration-dotted underline-offset-2",
        tier: "border-line bg-paper font-mono text-ink",
        cost: "border-vermilion/40 bg-transparent font-semibold text-vermilion",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
