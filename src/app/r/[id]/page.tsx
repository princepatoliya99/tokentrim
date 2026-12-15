import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";

import { ReportView } from "@/components/results/report-view";
import { Button } from "@/components/ui/button";
import { ReceiptCard, ReceiptRow } from "@/components/ui/receipt";
import { formatMoney, formatPercent } from "@/lib/format";
import { reportFromShareData } from "@/lib/server/report-token";
import { getPublicReport } from "@/lib/server/store";

/**
 * Public shared report. Server-rendered from the stored report (Supabase
 * when configured, in-memory demo store otherwise — see lib/server/store).
 * Unknown ids get a custom receipt-voice not-found state, not a crash.
 */

const loadReport = cache(async (id: string, shareData?: string) => {
  try {
    // Demo mode: in-memory store may miss across serverless instances;
    // ?d= share data recomputes the identical report deterministically.
    return (await getPublicReport(id)) ?? reportFromShareData(id, shareData);
  } catch {
    return reportFromShareData(id, shareData);
  }
});

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ d?: string }>;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const { d } = await searchParams;
  const report = await loadReport(id, d);
  const ogUrl = d ? `/api/og/${id}?d=${encodeURIComponent(d)}` : `/api/og/${id}`;

  if (!report) {
    return {
      title: "Report not found — TokenTrim",
      description: "This TokenTrim audit link doesn't exist or has expired.",
    };
  }

  const { result } = report;
  const title = `TokenTrim audit — saving ${formatMoney(result.savingMonthly)}/month (${formatPercent(result.savingPercent)})`;
  const description = `${formatMoney(result.currentMonthly)}/month today → ${formatMoney(result.optimisedMonthly)}/month optimised. That's ${formatMoney(result.annualSaving)} a year, itemised lever by lever.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: ogUrl, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogUrl],
    },
  };
}

export default async function PublicReportPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { d } = await searchParams;
  const report = await loadReport(id, d);

  if (!report) {
    return (
      <section className="mx-auto w-full max-w-xl px-4 py-20 sm:px-6">
        <ReceiptCard>
          <p className="font-mono text-xs uppercase tracking-widest text-muted">Report not found</p>
          <h1 className="mt-2 font-display text-4xl leading-tight">
            This receipt has been torn up.
          </h1>
          <div className="mt-5">
            <ReceiptRow label="Report requested" valueText="not found" />
            <ReceiptRow label="Amount due" value={0} emphasis />
          </div>
          <p className="mt-4 text-sm text-muted">
            The link may be mistyped, or the report may have expired. Your own audit takes about a
            minute and needs no account.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/audit">Run your own audit</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/">Back to TokenTrim</Link>
            </Button>
          </div>
        </ReceiptCard>
      </section>
    );
  }

  const created = new Date(report.createdAt);
  const createdLabel = Number.isNaN(created.getTime())
    ? null
    : created.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });

  return (
    <div>
      <ReportView result={report.result} lines={report.lines} reportId={report.id} isPublic />
      {createdLabel ? (
        <p className="mx-auto w-full max-w-6xl px-4 pb-10 text-sm text-muted sm:px-6">
          Shared report created {createdLabel}. Prices are the dated snapshot shown in Assumptions
          &amp; sources.
        </p>
      ) : null}
    </div>
  );
}
