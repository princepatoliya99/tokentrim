"use client";

import { ExternalLink, ScrollText } from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogTitle, DrawerContent } from "@/components/ui/dialog";
import { PRICE_SNAPSHOT_DATE, type ModelInfo } from "@/lib/data/models";
import { CACHE_WRITE_SHARE, ROUTING_EASY_SHARE, TASK_LABELS } from "@/lib/engine";
import { formatPercent } from "@/lib/format";
import type { ReportResult, TaskType } from "@/lib/types";

/**
 * Every assumption behind the numbers, in one drawer: committed-capacity
 * terms, routing easy shares, the cache/batch partition, the price
 * snapshot date, and a source link for every model this report used.
 */
export function AssumptionsDrawer({ result }: { result: ReportResult }) {
  const [open, setOpen] = React.useState(false);

  const modelsUsed = React.useMemo(() => {
    const byId = new Map<string, ModelInfo>();
    for (const lineResult of result.lines) {
      byId.set(lineResult.currentModel.id, lineResult.currentModel);
      byId.set(lineResult.recommendedModel.id, lineResult.recommendedModel);
      for (const segment of lineResult.segments) byId.set(segment.model.id, segment.model);
    }
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [result]);

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <ScrollText aria-hidden /> Assumptions &amp; sources
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DrawerContent aria-describedby={undefined}>
          <DialogTitle>Assumptions &amp; sources</DialogTitle>
          <DialogDescription>
            Exactly how this receipt was calculated. No hidden multipliers.
          </DialogDescription>

          <div className="mt-6 space-y-6 text-sm leading-relaxed">
            <section>
              <h3 className="font-display text-lg">Lever order</h3>
              <p className="mt-1 text-muted">
                Baseline → downgrade <em>or</em> routing (whichever saves more; never both) → prompt
                caching → batch pricing → committed capacity. Each lever acts on what the previous
                one left, so savings never double-count.
              </p>
            </section>

            <section>
              <h3 className="font-display text-lg">Committed capacity: 20%</h3>
              <p className="mt-1 text-muted">
                The final step assumes a 20% Meterline committed-capacity discount on what remains.
                It is always shown separately: the self-serve saving above it does not depend on
                buying anything.
              </p>
            </section>

            <section>
              <h3 className="font-display text-lg">Routing easy shares</h3>
              <p className="mt-1 text-muted">
                When routing wins, this share of requests is assumed simple enough for a small
                (T3/T4) model; the rest stays on your current model. Drag the what-if slider to test
                your own split.
              </p>
              <ul className="mt-2 space-y-1">
                {(Object.entries(ROUTING_EASY_SHARE) as [TaskType, number][]).map(
                  ([task, share]) => (
                    <li key={task} className="flex items-baseline capitalize">
                      <span>{TASK_LABELS[task]}</span>
                      <span aria-hidden className="leader" />
                      <span className="money">{formatPercent(share)}</span>
                    </li>
                  ),
                )}
              </ul>
            </section>

            <section>
              <h3 className="font-display text-lg">Caching &amp; batch never stack</h3>
              <p className="mt-1 text-muted">
                Cached-prefix tokens are priced as {formatPercent(CACHE_WRITE_SHARE * 100)} cache
                writes and {formatPercent((1 - CACHE_WRITE_SHARE) * 100)} cache reads. Caching
                savings count only on real-time traffic and the batch discount only on the batchable
                share — disjoint traffic, so the two levers never claim the same request twice.
              </p>
            </section>

            <section>
              <h3 className="font-display text-lg">Price snapshot</h3>
              <p className="mt-1 text-muted">
                List prices as checked on{" "}
                <time dateTime={PRICE_SNAPSHOT_DATE}>{PRICE_SNAPSHOT_DATE}</time>, USD per 1M
                tokens, standard tier. Providers change prices; treat this as a dated snapshot, not
                a quote.
              </p>
            </section>

            <section>
              <h3 className="font-display text-lg">Models in this report</h3>
              <ul className="mt-2 space-y-3">
                {modelsUsed.map((model) => (
                  <li key={model.id} className="border-b border-line/60 pb-3 last:border-0">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {model.name}
                      <span className="text-muted">({model.providerLabel})</span>
                      {model.verification === "todo-verify" ? (
                        <Badge variant="inferred">price to verify</Badge>
                      ) : null}
                    </p>
                    <p className="money mt-0.5 text-muted">
                      ${model.inputPer1M} in / ${model.outputPer1M} out per 1M tokens · checked{" "}
                      {model.checkedDate}
                    </p>
                    <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                      <a
                        href={model.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-green underline decoration-dotted underline-offset-2"
                      >
                        Price source <ExternalLink className="size-3.5" aria-hidden />
                      </a>
                      <a
                        href={model.tierSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-green underline decoration-dotted underline-offset-2"
                      >
                        Tier source <ExternalLink className="size-3.5" aria-hidden />
                      </a>
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </DrawerContent>
      </Dialog>
    </>
  );
}
