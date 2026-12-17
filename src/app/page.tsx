import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import dynamic from "next/dynamic";

// Below-fold sections are code-split (still server-rendered) so their JS
// hydrates after the hero instead of blocking first interaction.
const HowItWorks = dynamic(() =>
  import("@/components/landing/landing-sections").then((mod) => mod.HowItWorks),
);
const LeverExplainer = dynamic(() =>
  import("@/components/landing/landing-sections").then((mod) => mod.LeverExplainer),
);
const TrustStrip = dynamic(() =>
  import("@/components/landing/landing-sections").then((mod) => mod.TrustStrip),
);
const MockedSocialProof = dynamic(() =>
  import("@/components/landing/landing-sections").then((mod) => mod.MockedSocialProof),
);
const Faq = dynamic(() =>
  import("@/components/landing/landing-sections").then((mod) => mod.Faq),
);
const FinalCta = dynamic(() =>
  import("@/components/landing/landing-sections").then((mod) => mod.FinalCta),
);
import { LiveReceiptWidget } from "@/components/landing/live-receipt-widget";
import { SampleReportButton } from "@/components/landing/sample-report-button";
import { SITE_URL } from "@/lib/site";
import { Button } from "@/components/ui/button";
import { MODELS, PRICE_SNAPSHOT_DATE, PROVIDERS } from "@/lib/data/models";

const PAGE_TITLE = "TokenTrim — Your AI bill, audited line by line";
const PAGE_DESCRIPTION =
  "Free LLM bill audit: describe your workload, see what you spend today, what you could pay, and exactly which lever saves what. Prices sourced and dated.";
const OG_IMAGE = `${SITE_URL}/api/og/default`;

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    type: "website",
    url: SITE_URL,
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: PAGE_TITLE }],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [OG_IMAGE],
  },
};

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
              <Link prefetch={false} href="/audit">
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
