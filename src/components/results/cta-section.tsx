"use client";

import { BellRing, CalendarCheck, Mail } from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatMoney, formatPercent } from "@/lib/format";
import type { ReportResult } from "@/lib/types";

import { track } from "./api-adapter";
import { ctaBandForSaving } from "./cta";
import { LeadPanel, type LeadPanelMode } from "./lead-panel";

/**
 * The call to action earns its prominence from the saving (cta.ts):
 *  - qualified (>$1,000/mo): prominent Meterline book-a-call card. Links to
 *    NEXT_PUBLIC_METERLINE_BOOKING_URL when configured; otherwise opens the
 *    email panel as a meterline_call lead.
 *  - mid ($50–$1,000/mo): email-the-report card.
 *  - efficient (<$50/mo): honest "already efficient" state + price-drop
 *    notify signup. No fake urgency, no book-a-call push.
 */
export function CtaSection({
  result,
  reportId,
}: {
  result: ReportResult;
  reportId: string | null;
}) {
  const [panelMode, setPanelMode] = React.useState<LeadPanelMode | null>(null);
  const band = ctaBandForSaving(result.savingMonthly);
  const bookingUrl = process.env.NEXT_PUBLIC_METERLINE_BOOKING_URL;

  function openPanel(mode: LeadPanelMode) {
    track(`cta_clicked_${mode}`);
    setPanelMode(mode);
  }

  return (
    <section aria-label="Next steps">
      {band === "qualified" ? (
        <Card className="border-ink bg-ink text-paper">
          <CardContent className="p-6 sm:p-8">
            <Badge variant="savings">
              Saving {formatMoney(result.savingMonthly)}/month ·{" "}
              {formatPercent(result.savingPercent)}
            </Badge>
            <h2 className="mt-4 font-display text-3xl leading-tight sm:text-4xl">
              That&apos;s {formatMoney(result.annualSaving)} a year. Meterline can help you actually
              bank it.
            </h2>
            <p className="mt-3 max-w-2xl text-paper/80">
              Book a call and Meterline will walk through this receipt line by line — including the
              committed-capacity terms behind the final 20% — and what it takes to switch without
              dropping quality.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {bookingUrl ? (
                <Button asChild size="lg">
                  <a
                    href={bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => track("cta_clicked_meterline_call")}
                  >
                    <CalendarCheck aria-hidden /> Book a call with Meterline
                  </a>
                </Button>
              ) : (
                <Button size="lg" onClick={() => openPanel("meterline_call")}>
                  <CalendarCheck aria-hidden /> Book a call with Meterline
                </Button>
              )}
              <Button
                variant="outline"
                size="lg"
                className="border-paper/40 bg-transparent text-paper hover:border-paper"
                onClick={() => openPanel("save_report")}
              >
                <Mail aria-hidden /> Email me this report
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : band === "mid" ? (
        <Card>
          <CardContent className="p-6 sm:p-8">
            <h2 className="font-display text-3xl leading-tight">
              Worth {formatMoney(result.annualSaving)} a year. Keep the receipt.
            </h2>
            <p className="mt-3 max-w-2xl text-muted">
              Email this report to yourself (or your team) with every lever, assumption and price
              source attached — then switch at your own pace. The self-serve saving needs no
              one&apos;s permission.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => openPanel("save_report")}>
                <Mail aria-hidden /> Email me this report
              </Button>
              <Button variant="outline" size="lg" onClick={() => openPanel("notify")}>
                <BellRing aria-hidden /> Notify me about price drops
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-6 sm:p-8">
            <Badge variant="neutral">Already efficient</Badge>
            <h2 className="mt-4 font-display text-3xl leading-tight">
              Honestly? You&apos;re already running lean.
            </h2>
            <p className="mt-3 max-w-2xl text-muted">
              The best alternative we can find saves{" "}
              {result.savingMonthly > 0.005
                ? `only ${formatMoney(result.savingMonthly)}/month`
                : "nothing"}{" "}
              on these assumptions — not worth a migration. No book-a-call pitch from us. If prices
              drop, though, the maths changes:
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => openPanel("notify")}>
                <BellRing aria-hidden /> Notify me about price drops
              </Button>
              <Button variant="outline" size="lg" onClick={() => openPanel("save_report")}>
                <Mail aria-hidden /> Email me this report anyway
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <LeadPanel mode={panelMode} reportId={reportId} onClose={() => setPanelMode(null)} />
    </section>
  );
}
