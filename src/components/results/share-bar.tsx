"use client";

import { Check, Download, Link2 } from "lucide-react";
import Image from "next/image";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney, formatMoneyWhole, formatPercent } from "@/lib/format";
import { sharePath } from "@/lib/share-data";
import type { ReportResult, WorkloadLineInput } from "@/lib/types";

import { track } from "./api-adapter";

/**
 * Share this receipt: copy the link, post to X / LinkedIn with prefilled
 * text, or download a PNG headline card drawn on a canvas (no extra
 * dependency). When the report has an id, its OG image is previewed.
 */

function drawHeadlinePng(result: ReportResult): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);

  // Paper background + receipt card.
  ctx.fillStyle = "#F6F3EC";
  ctx.fillRect(0, 0, 1200, 630);
  ctx.fillStyle = "#FFFDF8";
  ctx.strokeStyle = "#E3DECF";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(60, 60, 1080, 510, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#6B675C";
  ctx.font = "600 24px ui-monospace, monospace";
  ctx.fillText("TOKENTRIM AUDIT · ITEMISED RECEIPT", 110, 130);

  ctx.fillStyle = "#14130F";
  ctx.font = "600 54px Georgia, serif";
  ctx.fillText("Your LLM bill, audited.", 110, 200);

  // Current spend, vermilion + struck through.
  ctx.font = "600 44px Georgia, serif";
  const currentText = `${formatMoneyWhole(result.currentMonthly)}/mo today`;
  ctx.fillStyle = "#E8452C";
  ctx.fillText(currentText, 110, 290);
  const currentWidth = ctx.measureText(currentText).width;
  ctx.strokeStyle = "#E8452C";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(106, 276);
  ctx.lineTo(114 + currentWidth, 276);
  ctx.stroke();

  // Optimised spend on a lime highlight.
  const optimisedText = `${formatMoneyWhole(result.optimisedMonthly)}/mo optimised`;
  ctx.font = "600 44px Georgia, serif";
  const optimisedWidth = ctx.measureText(optimisedText).width;
  ctx.fillStyle = "#C6F432";
  ctx.fillRect(102, 322, optimisedWidth + 20, 58);
  ctx.fillStyle = "#14130F";
  ctx.fillText(optimisedText, 112, 366);

  // Annual saving, largest.
  ctx.fillStyle = "#1F6B3A";
  ctx.font = "700 84px Georgia, serif";
  ctx.fillText(`${formatMoneyWhole(result.annualSaving)} saved / year`, 110, 478);

  ctx.fillStyle = "#6B675C";
  ctx.font = "26px system-ui, sans-serif";
  ctx.fillText(
    `${formatPercent(result.savingPercent)} of today's bill · TokenTrim by Meterline`,
    110,
    530,
  );

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

export function ShareBar({
  result,
  reportId,
  lines,
}: {
  result: ReportResult;
  reportId: string | null;
  lines: WorkloadLineInput[];
}) {
  const [copied, setCopied] = React.useState(false);
  const [downloading, setDownloading] = React.useState(false);
  // Origin is client-only; server snapshot is "" so hydration matches.
  const shareUrl = React.useSyncExternalStore(
    () => () => {},
    () =>
      reportId ? `${window.location.origin}${sharePath(reportId, lines)}` : window.location.href,
    () => "",
  );

  const shareText = `My LLM bill, audited: ${formatMoney(result.currentMonthly)}/mo today → ${formatMoney(result.optimisedMonthly)}/mo optimised. That's ${formatMoney(result.annualSaving)}/year (${formatPercent(result.savingPercent)}) with TokenTrim.`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = shareUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
    toast.success("Link copied", { description: shareUrl });
    track("share_link_copied");
  }

  async function downloadPng() {
    setDownloading(true);
    try {
      const blob = await drawHeadlinePng(result);
      if (!blob) throw new Error("Canvas unavailable");
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "tokentrim-audit.png";
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success("PNG downloaded");
      track("share_png_downloaded");
    } catch {
      toast.error("Couldn't draw the PNG in this browser.");
    } finally {
      setDownloading(false);
    }
  }

  const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Share this receipt</CardTitle>
        <p className="mt-1 text-sm text-muted">
          {reportId
            ? "Anyone with the link can view this report — no account needed."
            : "Create a shareable link above to let anyone view this report."}
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap gap-3">
          <Button variant="ink" onClick={copyLink} disabled={!shareUrl}>
            {copied ? <Check aria-hidden /> : <Link2 aria-hidden />}
            {copied ? "Copied" : "Copy link"}
          </Button>
          <Button asChild variant="outline">
            <a
              href={xUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("share_x")}
            >
              Post to X
            </a>
          </Button>
          <Button asChild variant="outline">
            <a
              href={linkedInUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("share_linkedin")}
            >
              Share on LinkedIn
            </a>
          </Button>
          <Button variant="outline" onClick={downloadPng} disabled={downloading}>
            <Download aria-hidden />
            {downloading ? "Drawing…" : "Download PNG"}
          </Button>
        </div>

        {reportId ? (
          <figure>
            <Image
              src={`/api/og/${reportId}`}
              alt={`Social preview card for this audit: saving ${formatMoney(result.annualSaving)} per year`}
              width={1200}
              height={630}
              unoptimized
              className="w-full max-w-xl rounded-card border border-line"
            />
            <figcaption className="mt-2 text-xs text-muted">
              How this report previews when shared.
            </figcaption>
          </figure>
        ) : null}
      </CardContent>
    </Card>
  );
}
