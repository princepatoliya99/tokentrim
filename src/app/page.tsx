import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Link from "next/link";

import {
  Faq,
  FinalCta,
  HowItWorks,
  LeverExplainer,
  MockedSocialProof,
  TrustStrip,
} from "@/components/landing/landing-sections";
import { SampleReportButton } from "@/components/landing/sample-report-button";
import { Button } from "@/components/ui/button";
import { MODELS, PRICE_SNAPSHOT_DATE, PROVIDERS } from "@/lib/data/models";

export const metadata: Metadata = {
  title: "TokenTrim — Your AI bill, audited line by line",
  description:
    "Free LLM bill audit: describe your workload, see what you spend today, what you could pay, and exactly which lever saves what. Prices sourced and dated.",
};

/** The live receipt pulls in the engine + motion; load it lazily. */
const LiveReceiptWidget = dynamic(
  () => import("@/components/landing/live-receipt-widget").then((mod) => mod.LiveReceiptWidget),
  {
    loading: () => (
      <div aria-hidden className="min-h-[480px] rounded-card border border-line bg-card p-5">
        <p className="font-mono text-xs uppercase tracking-widest text-muted">
          Live audit · illustrative
        </p>
        <div className="mt-6 space-y-3">
          <div className="h-11 rounded-control bg-line/60" />
          <div className="h-11 rounded-control bg-line/60" />
          <div className="h-6 w-2/3 rounded-control bg-line/60" />
          <div className="h-6 w-1/2 rounded-control bg-line/60" />
        </div>
      </div>
    ),
  },
);

export default function HomePage() {
  return (
    <>
      <section className="mx-auto grid w-full max-w-6xl gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-2 lg:items-center lg:pt-16">
        <div>
          <p className="font-mono text-sm uppercase tracking-widest text-green">
            Free LLM bill audit
          </p>
          <h1 className="mt-4 font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">
            Your AI bill, audited line by line.
          </h1>
          <p className="mt-5 max-w-md text-lg text-muted">
            Describe your workload. See what you spend, what you could pay, and which lever saves
            what.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/audit">
                Audit my LLM bill
                <ArrowRight aria-hidden />
              </Link>
            </Button>
            <SampleReportButton />
          </div>
          <p className="mt-6 text-sm text-muted">
            No signup, no API keys. {MODELS.length} models across {PROVIDERS.length} providers,
            prices checked {PRICE_SNAPSHOT_DATE}.
          </p>
        </div>

        <LiveReceiptWidget />
      </section>

      <HowItWorks />
      <LeverExplainer />
      <TrustStrip />
      <MockedSocialProof />
      <Faq />
      <FinalCta />
    </>
  );
}
