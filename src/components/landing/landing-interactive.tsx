/**
 * Lever tabs + FAQ with zero client JS: radio inputs + CSS :has() for the
 * tabs, native <details> for the FAQ. Server-rendered, keyboard-operable,
 * and nothing to hydrate below the hero.
 */

import { ArrowRight, ChevronDown } from "lucide-react";
import type * as React from "react";

import { Reveal, RevealItem, SectionHeading } from "@/components/landing/reveal";
import { PRICE_SNAPSHOT_DATE } from "@/lib/data/models";
import { cn } from "@/lib/utils";

function DiagramBox({
  children,
  tone = "plain",
}: {
  children: React.ReactNode;
  tone?: "plain" | "cost" | "saving";
}) {
  return (
    <span
      className={cn(
        "inline-flex min-h-11 items-center rounded-control border px-3 py-1 text-center text-sm font-medium",
        tone === "plain" && "border-line bg-paper text-ink",
        tone === "cost" && "border-vermilion/50 text-vermilion line-through decoration-2",
        tone === "saving" && "border-ink/20 bg-lime text-on-lime",
      )}
    >
      {children}
    </span>
  );
}

function FlowArrow({ label }: { label?: string }) {
  return (
    <span className="inline-flex flex-col items-center text-muted" aria-hidden>
      <span className="motion-safe:animate-[flow-arrow_1.6s_ease-in-out_infinite]">
        <ArrowRight className="size-5" />
      </span>
      {label && <span className="font-mono text-[11px]">{label}</span>}
    </span>
  );
}

const LEVERS = [
  {
    id: "downgrade",
    name: "Downgrade",
    body: "Swap to the cheapest model that still clears the quality tier your task needs. Classification rarely needs a frontier model — the audit proves which tier is enough.",
    diagram: (
      <>
        <DiagramBox tone="cost">Flagship $8/1M</DiagramBox>
        <FlowArrow label="same tier" />
        <DiagramBox tone="saving">Efficient $1/1M</DiagramBox>
      </>
    ),
  },
  {
    id: "routing",
    name: "Routing",
    body: "Send the easy share of requests to a small model and keep the hard ones on the frontier. The audit assumes a stated easy-share per task type and shows it in the report.",
    diagram: (
      <>
        <DiagramBox>All traffic</DiagramBox>
        <FlowArrow label="split" />
        <span className="inline-flex flex-col gap-1">
          <DiagramBox tone="saving">60% easy → small</DiagramBox>
          <DiagramBox>40% hard → frontier</DiagramBox>
        </span>
      </>
    ),
  },
  {
    id: "caching",
    name: "Caching",
    body: "If most of your prompt is the same system text every time, prompt caching bills that repeated prefix at a fraction of the input price. We model real cache read/write rates.",
    diagram: (
      <>
        <DiagramBox>Same 1,000-token prefix</DiagramBox>
        <FlowArrow label="cached" />
        <DiagramBox tone="saving">Read at ~5% of input price</DiagramBox>
      </>
    ),
  },
  {
    id: "batch",
    name: "Batch",
    body: "Work that can wait up to 24 hours — nightly tagging, backfills, evals — usually qualifies for batch pricing, typically 50% off. Tell us what share can wait.",
    diagram: (
      <>
        <DiagramBox>Nightly job</DiagramBox>
        <FlowArrow label="24h window" />
        <DiagramBox tone="saving">Batch −50%</DiagramBox>
      </>
    ),
  },
  {
    id: "committed",
    name: "Committed",
    body: "Meterline committed capacity takes a further 20% off what remains. It is always shown separately, outside the headline saving — the free report never depends on buying anything.",
    diagram: (
      <>
        <DiagramBox>Optimised bill</DiagramBox>
        <FlowArrow label="commit" />
        <DiagramBox tone="saving">Extra −20%</DiagramBox>
      </>
    ),
  },
] as const;

export function LeverExplainer() {
  return (
    <section aria-labelledby="levers-heading" className="cv-auto border-y border-line bg-card/60">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <Reveal>
          <RevealItem>
            <div id="levers-heading">
              <SectionHeading
                eyebrow="The five levers"
                title="Every saving, named and priced"
                intro="Levers apply in order — downgrade or routing first, then caching, then batch. Committed capacity is priced last and reported separately."
              />
            </div>
          </RevealItem>
          <RevealItem>
            <fieldset className="lever-tabs mt-8">
              <legend className="sr-only">Savings levers</legend>
              <div className="flex flex-wrap gap-2">
                {LEVERS.map((item, index) => (
                  <span key={item.id} className="contents">
                    <input
                      type="radio"
                      name="lever"
                      id={`lever-tab-${item.id}`}
                      defaultChecked={index === 0}
                      className="peer sr-only"
                    />
                    <label
                      htmlFor={`lever-tab-${item.id}`}
                      className="flex min-h-11 cursor-pointer items-center rounded-control border border-line bg-paper px-4 text-sm font-medium text-muted transition-colors hover:text-ink peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"
                    >
                      {item.name}
                    </label>
                  </span>
                ))}
              </div>
              {LEVERS.map((lever) => (
                <div
                  key={lever.id}
                  data-lever-panel={lever.id}
                  className="lever-panel mt-4 rounded-card border border-line bg-paper p-5 sm:p-6"
                >
                  <div aria-hidden className="flex flex-wrap items-center gap-3">
                    {lever.diagram}
                  </div>
                  <p className="mt-4 max-w-2xl text-lg text-muted">{lever.body}</p>
                </div>
              ))}
            </fieldset>
          </RevealItem>
        </Reveal>
      </div>
    </section>
  );
}

const FAQS = [
  {
    q: "Is my data stored?",
    a: "Your audit inputs are saved in your own browser so a reload does not lose your work. If you create a report, the workload lines (models, volumes, token sizes) are stored so the report link works — never your prompts, documents, or API keys, which we never ask for.",
  },
  {
    q: "How accurate is this?",
    a: "As accurate as your inputs. The math is exact list-price arithmetic on sourced prices; the judgement calls — quality tiers per task, the easy-traffic share for routing, cache write share — are stated as assumptions on every report so you can challenge them. Treat the headline as a well-sourced estimate, not a quote.",
  },
  {
    q: "Will a cheaper model hurt quality?",
    a: "Only models that clear the quality tier for your task type are recommended, and you set the bar: must-stay-frontier, good enough, or cheapest that works. The report names the recommended model and the tier reasoning so you can eval before switching.",
  },
  {
    q: "Where do the prices come from?",
    a: `Official provider pricing pages, checked ${PRICE_SNAPSHOT_DATE} and re-verified on a schedule. Each model in the registry carries its source URL and checked date, and every report shows the snapshot it was priced against.`,
  },
  {
    q: "What is committed capacity?",
    a: "Meterline sells committed LLM capacity at 20% below list. In the audit it is always the last lever and always reported separately from the self-serve saving — the free report stands on its own whether or not you ever buy anything.",
  },
  {
    q: "What does the audit cost?",
    a: "Nothing. Running an audit and reading the full report is free, with no signup. We only ask for an email if you want the report saved, sent to you, or price-drop alerts.",
  },
] as const;

export function Faq() {
  return (
    <section aria-labelledby="faq-heading" className="cv-auto border-t border-line bg-card/60">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <Reveal>
          <RevealItem>
            <h2 id="faq-heading" className="font-display text-3xl tracking-tight sm:text-4xl">
              Questions, answered plainly
            </h2>
          </RevealItem>
          <RevealItem>
            <div className="mt-8 divide-y divide-line border-y border-line">
              {FAQS.map((faq, index) => (
                <details key={faq.q} open={index === 0} className="group">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-medium [&::-webkit-details-marker]:hidden">
                    {faq.q}
                    <ChevronDown
                      aria-hidden
                      className="size-5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180"
                    />
                  </summary>
                  <p className="max-w-3xl pb-5 text-muted">{faq.a}</p>
                </details>
              ))}
            </div>
          </RevealItem>
        </Reveal>
      </div>
    </section>
  );
}
