"use client";

/**
 * Landing sections below the hero: how it works, the five levers,
 * trust strip, clearly-labelled mocked social proof, FAQ, final CTA.
 * Scroll reveals respect prefers-reduced-motion.
 */

import {
  ArrowDown,
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  ClipboardList,
  FileSearch,
  ReceiptText,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import * as React from "react";

import { SampleReportButton } from "@/components/landing/sample-report-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MODELS, PRICE_SNAPSHOT_DATE, PROVIDERS } from "@/lib/data/models";
import { fadeOnly, fadeUp, stagger } from "@/lib/motion";
import { cn } from "@/lib/utils";

function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
      variants={reduceMotion ? fadeOnly : stagger}
    >
      {children}
    </motion.div>
  );
}

function RevealItem({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div className={className} variants={reduceMotion ? fadeOnly : fadeUp}>
      {children}
    </motion.div>
  );
}

function SectionHeading({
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

/* ------------------------------------------------------------------ */
/* How it works                                                        */
/* ------------------------------------------------------------------ */

const STEPS = [
  {
    icon: ClipboardList,
    title: "Describe your workload",
    body: "Plain English or a short form: model, monthly requests, token sizes, and how good the answers need to be. Two minutes, no API keys, no signup.",
  },
  {
    icon: FileSearch,
    title: "We audit every line",
    body: "The engine prices your lines against every model in the registry and tests five savings levers in order, keeping only the ones that clear your quality bar.",
  },
  {
    icon: ReceiptText,
    title: "Get an itemised receipt",
    body: "What you pay today, what you could pay, and exactly which lever saves what — with sourced prices and assumptions you can challenge.",
  },
] as const;

export function HowItWorks() {
  return (
    <section aria-labelledby="how-heading" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
      <Reveal>
        <RevealItem>
          <div id="how-heading">
            <SectionHeading eyebrow="How it works" title="Three steps to a smaller bill" />
          </div>
        </RevealItem>
        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <RevealItem key={step.title}>
              <Card className="h-full p-5">
                <div className="flex items-center justify-between">
                  <step.icon className="size-6 text-green" aria-hidden />
                  <span className="font-mono text-sm text-muted">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-xl">{step.title}</h3>
                <p className="mt-2 text-muted">{step.body}</p>
              </Card>
            </RevealItem>
          ))}
        </ol>
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Lever explainer                                                     */
/* ------------------------------------------------------------------ */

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
  const reduceMotion = useReducedMotion();
  return (
    <span className="inline-flex flex-col items-center text-muted" aria-hidden>
      <motion.span
        animate={reduceMotion ? undefined : { x: [0, 4, 0] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
      >
        <ArrowRight className="size-5" />
      </motion.span>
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
  const [active, setActive] = React.useState<(typeof LEVERS)[number]["id"]>("downgrade");
  const tabRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const lever = LEVERS.find((l) => l.id === active) ?? LEVERS[0];

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    let next: number | null = null;
    if (event.key === "ArrowRight") next = (index + 1) % LEVERS.length;
    if (event.key === "ArrowLeft") next = (index - 1 + LEVERS.length) % LEVERS.length;
    if (next === null) return;
    event.preventDefault();
    const target = LEVERS[next];
    if (target) {
      setActive(target.id);
      tabRefs.current[next]?.focus();
    }
  }

  return (
    <section aria-labelledby="levers-heading" className="border-y border-line bg-card/60">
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
            <div role="tablist" aria-label="Savings levers" className="mt-8 flex flex-wrap gap-2">
              {LEVERS.map((item, index) => (
                <button
                  key={item.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`lever-tab-${item.id}`}
                  aria-selected={active === item.id}
                  aria-controls={`lever-panel-${item.id}`}
                  tabIndex={active === item.id ? 0 : -1}
                  onClick={() => setActive(item.id)}
                  onKeyDown={(e) => onKeyDown(e, index)}
                  className={cn(
                    "min-h-11 rounded-control border px-4 text-sm font-medium transition-colors",
                    active === item.id
                      ? "border-ink bg-ink text-paper"
                      : "border-line bg-paper text-muted hover:text-ink",
                  )}
                >
                  {item.name}
                </button>
              ))}
            </div>
            <div
              role="tabpanel"
              id={`lever-panel-${lever.id}`}
              aria-labelledby={`lever-tab-${lever.id}`}
              className="mt-4 rounded-card border border-line bg-paper p-5 sm:p-6"
            >
              <div aria-hidden className="flex flex-wrap items-center gap-3">
                {lever.diagram}
              </div>
              <p className="mt-4 max-w-2xl text-lg text-muted">{lever.body}</p>
            </div>
          </RevealItem>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Trust strip + mocked social proof                                   */
/* ------------------------------------------------------------------ */

export function TrustStrip() {
  return (
    <section aria-label="Pricing sources" className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
      <Reveal>
        <RevealItem>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-y border-dashed border-line py-5">
            <span className="inline-flex items-center gap-2 font-medium">
              <BadgeCheck className="size-5 text-green" aria-hidden />
              Prices checked {PRICE_SNAPSHOT_DATE}
            </span>
            <span className="text-muted">
              {MODELS.length} models across {PROVIDERS.length} providers, sourced from official
              pricing pages
            </span>
            <span className="text-muted">Every report dates and sources its prices</span>
            <span className="text-muted">No API keys. No signup to run an audit.</span>
          </div>
        </RevealItem>
      </Reveal>
    </section>
  );
}

const MOCKED_QUOTES = [
  {
    quote:
      "We were running ticket tagging on a frontier model. The receipt made the downgrade argument for us.",
    name: "Placeholder Person",
    role: "Head of Support, Example Co",
  },
  {
    quote:
      "The lever-by-lever breakdown is what sold it internally — caching alone paid for the quarter.",
    name: "Placeholder Person",
    role: "Platform Lead, Sample Inc",
  },
  {
    quote: "Finally a savings estimate that shows its assumptions instead of hiding them.",
    name: "Placeholder Person",
    role: "Founder, Demo Labs",
  },
] as const;

export function MockedSocialProof() {
  return (
    <section
      aria-labelledby="proof-heading"
      className="mx-auto w-full max-w-6xl px-4 py-8 pb-16 sm:px-6"
    >
      <Reveal>
        <RevealItem>
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="proof-heading" className="font-display text-3xl tracking-tight">
              What teams say
            </h2>
            <Badge variant="inferred">MOCKED — placeholder testimonials</Badge>
          </div>
          <p className="mt-2 text-muted">
            These quotes are mocked for layout purposes and are not real customers.
          </p>
        </RevealItem>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {MOCKED_QUOTES.map((item) => (
            <RevealItem key={item.role}>
              <figure className="h-full rounded-card border border-dashed border-line bg-card p-5">
                <Badge variant="inferred">MOCKED</Badge>
                <blockquote className="mt-3 text-lg leading-snug">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-4 text-sm text-muted">
                  {item.name} · {item.role}
                </figcaption>
              </figure>
            </RevealItem>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* FAQ + final CTA                                                     */
/* ------------------------------------------------------------------ */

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
  const [open, setOpen] = React.useState<number | null>(0);
  return (
    <section aria-labelledby="faq-heading" className="border-t border-line bg-card/60">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <Reveal>
          <RevealItem>
            <h2 id="faq-heading" className="font-display text-3xl tracking-tight sm:text-4xl">
              Questions, answered plainly
            </h2>
          </RevealItem>
          <RevealItem>
            <div className="mt-8 divide-y divide-line border-y border-line">
              {FAQS.map((faq, index) => {
                const expanded = open === index;
                return (
                  <div key={faq.q}>
                    <h3>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={`faq-panel-${index}`}
                        id={`faq-button-${index}`}
                        onClick={() => setOpen(expanded ? null : index)}
                        className="flex min-h-11 w-full items-center justify-between gap-4 py-4 text-left text-lg font-medium"
                      >
                        {faq.q}
                        <ChevronDown
                          aria-hidden
                          className={cn(
                            "size-5 shrink-0 text-muted transition-transform duration-200",
                            expanded && "rotate-180",
                          )}
                        />
                      </button>
                    </h3>
                    {expanded && (
                      <div
                        id={`faq-panel-${index}`}
                        role="region"
                        aria-labelledby={`faq-button-${index}`}
                        className="max-w-3xl pb-5 text-muted"
                      >
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </RevealItem>
        </Reveal>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section aria-labelledby="cta-heading" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
      <Reveal>
        <RevealItem>
          <div className="rounded-card border border-line bg-ink p-6 text-paper sm:p-10">
            <h2
              id="cta-heading"
              className="max-w-xl font-display text-3xl leading-tight tracking-tight sm:text-4xl"
            >
              Your next invoice could be smaller.
            </h2>
            <p className="mt-3 max-w-xl text-lg opacity-80">
              Run the audit, read the receipt, decide with the numbers in front of you.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/audit">
                  Audit my LLM bill
                  <ArrowDown aria-hidden className="-rotate-90" />
                </Link>
              </Button>
              <SampleReportButton variant="outline" label="See a sample report" />
            </div>
          </div>
        </RevealItem>
      </Reveal>
    </section>
  );
}
