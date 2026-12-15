/**
 * GET /api/og/[id] — 1200x630 share image (next/og ImageResponse),
 * receipt style: paper background, ink text, lime saving figure.
 *
 * Missing/unknown report ids return a generic branded image with 200
 * (not 404): social crawlers cache 404s aggressively, and a shared
 * link whose report expired should still unfurl as TokenTrim.
 */

import { ImageResponse } from "next/og";

import { formatMoneyWhole, formatPercent } from "@/lib/format";
import { reportFromShareData } from "@/lib/server/report-token";
import { getPublicReport, type StoredReport } from "@/lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PAPER = "#f6f3ec";
const INK = "#14130f";
const LIME = "#c6f432";
const MUTED = "#5c574a";
const LINE = "#d8d2c2";

function modelSummary(report: StoredReport): string {
  const names = report.result.lines.map(
    (line) => `${line.currentModel.name} -> ${line.recommendedModel.name}`,
  );
  const unique = [...new Set(names)];
  return (
    unique.slice(0, 2).join("   ·   ") +
    (unique.length > 2 ? `   ·   +${unique.length - 2} more` : "")
  );
}

function frame(children: React.ReactNode[]) {
  const keyed = children.map((child, index) => (
    <div key={index} style={{ display: "flex", flexDirection: "column" }}>
      {child}
    </div>
  ));
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: PAPER,
        color: INK,
        padding: "56px 64px",
        fontFamily: "sans-serif",
      }}
    >
      {keyed}
    </div>
  );
}

function header() {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div
          style={{
            display: "flex",
            width: 44,
            height: 44,
            backgroundColor: LIME,
            border: `3px solid ${INK}`,
            alignItems: "center",
            justifyContent: "center",
            fontSize: 26,
            fontWeight: 800,
          }}
        >
          T
        </div>
        <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: -0.5 }}>TokenTrim</div>
      </div>
      <div style={{ fontSize: 20, color: MUTED }}>LLM bill audit by Meterline</div>
    </div>
  );
}

function footer(note: string) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        borderTop: `2px dashed ${LINE}`,
        paddingTop: 24,
        fontSize: 20,
        color: MUTED,
      }}
    >
      <div>Find the cheapest model that still does the job.</div>
      <div>{note}</div>
    </div>
  );
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const shareData = new URL(request.url).searchParams.get("d");
  const report = /^[A-Za-z0-9_-]{6,32}$/.test(id)
    ? ((await getPublicReport(id)) ?? reportFromShareData(id, shareData))
    : reportFromShareData(id, shareData);

  const headers = {
    "cache-control": "public, max-age=86400, s-maxage=86400, immutable",
  };

  if (!report) {
    return new ImageResponse(
      frame([
        header(),
        <div key="body" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 72,
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: -1.5,
            }}
          >
            Your LLM bill is
            <br />
            probably too high.
          </div>
          <div style={{ fontSize: 28, color: MUTED }}>
            Free audit: downgrade, routing, caching, batch — priced line by line.
          </div>
        </div>,
        footer("tokentrim"),
      ]),
      { width: 1200, height: 630, headers },
    );
  }

  const { result } = report;
  return new ImageResponse(
    frame([
      header(),
      <div key="body" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ fontSize: 24, color: MUTED, letterSpacing: 2 }}>ESTIMATED SAVING</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
          <div
            style={{
              display: "flex",
              backgroundColor: LIME,
              border: `3px solid ${INK}`,
              padding: "6px 22px",
              fontSize: 84,
              fontWeight: 800,
              letterSpacing: -2,
              lineHeight: 1.05,
            }}
          >
            {`${formatMoneyWhole(result.savingMonthly)}/mo`}
          </div>
          <div style={{ fontSize: 34, fontWeight: 700 }}>
            {`${formatPercent(result.savingPercent)} less`}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 30 }}>
          {`${formatMoneyWhole(result.currentMonthly)}/mo now  ->  ${formatMoneyWhole(result.optimisedMonthly)}/mo optimised  (${formatMoneyWhole(result.annualSaving)}/yr)`}
        </div>
        <div style={{ fontSize: 23, color: MUTED }}>{modelSummary(report)}</div>
      </div>,
      footer(`report ${report.id}`),
    ]),
    { width: 1200, height: 630, headers },
  );
}
