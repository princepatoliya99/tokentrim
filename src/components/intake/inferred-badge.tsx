"use client";

import { Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/**
 * Marks a field the intake model guessed rather than read from the
 * user's description. Dotted/dashed styling is the non-colour cue;
 * the tooltip explains what to do about it.
 */
export function InferredBadge({ fieldLabel }: { fieldLabel?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={
            fieldLabel
              ? `${fieldLabel} was inferred from your description — please check it`
              : "Inferred from your description — please check it"
          }
          className="inline-flex min-h-6 items-center rounded-control"
        >
          <Badge variant="inferred">
            <Sparkles className="size-3" aria-hidden />
            inferred
          </Badge>
        </button>
      </TooltipTrigger>
      <TooltipContent>
        We guessed this from your description rather than reading it directly. Check it before
        confirming — the audit is only as good as these numbers.
      </TooltipContent>
    </Tooltip>
  );
}
