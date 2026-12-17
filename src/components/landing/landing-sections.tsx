/**
 * Landing sections below the hero (server components): how it works, trust
 * strip, clearly-labelled mocked social proof, final CTA. Interactive
 * lever tabs + FAQ live in landing-interactive.tsx; scroll reveals in
 * reveal.tsx. Keeping these on the server keeps hydration (and TBT) low.
 */

import { ArrowDown, BadgeCheck, ClipboardList, FileSearch, ReceiptText } from "lucide-react";
import Link from "next/link";

import { Reveal, RevealItem, SectionHeading } from "@/components/landing/reveal";
import { SampleReportButton } from "@/components/landing/sample-report-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MODELS, PRICE_SNAPSHOT_DATE, PROVIDERS } from "@/lib/data/models";

export { Faq, LeverExplainer } from "@/components/landing/landing-interactive";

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
    <section aria-labelledby="how-heading" className="cv-auto mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
      <Reveal>
        <RevealItem>
          <div id="how-heading">
            <SectionHeading eyebrow="How it works" title="Three steps to a smaller bill" />
          </div>
        </RevealItem>
        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title}>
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
            </li>
          ))}
        </ol>
      </Reveal>
    </section>
  );
}


/* ------------------------------------------------------------------ */
/* Trust strip + mocked social proof                                   */
/* ------------------------------------------------------------------ */

export function TrustStrip() {
  return (
    <section aria-label="Pricing sources" className="cv-auto mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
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
      className="cv-auto mx-auto w-full max-w-6xl px-4 py-8 pb-16 sm:px-6"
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


export function FinalCta() {
  return (
    <section aria-labelledby="cta-heading" className="cv-auto mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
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
                <Link prefetch={false} href="/audit">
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
