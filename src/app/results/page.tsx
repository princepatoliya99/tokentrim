"use client";

import { Link2, PencilLine, ReceiptText } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";

import { ReportView } from "@/components/results/report-view";
import { createShareableReport, track } from "@/components/results/api-adapter";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { calculateReport } from "@/lib/engine";
import { sharePath } from "@/lib/share-data";
import { useAuditStore } from "@/lib/store/use-audit-store";
import type { ReportResult } from "@/lib/types";

/**
 * Your audit results. Lines come from the intake store and are priced
 * locally with the real engine, so the receipt renders instantly and
 * offline; "Create shareable link" persists the report server-side and
 * swaps in the public /r/[id] URL.
 */
export default function ResultsPage() {
  const lines = useAuditStore((state) => state.lines);
  const reportId = useAuditStore((state) => state.reportId);
  const loadSample = useAuditStore((state) => state.loadSample);
  const setReportId = useAuditStore((state) => state.setReportId);
  const [creating, setCreating] = React.useState(false);
  const trackedRef = React.useRef(false);

  const computed = React.useMemo<
    { ok: true; result: ReportResult } | { ok: false; error: string }
  >(() => {
    if (lines.length === 0) return { ok: false, error: "empty" };
    try {
      return { ok: true, result: calculateReport(lines) };
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof Error && error.message.startsWith("Unknown modelId")
            ? "One of your lines doesn't have a model picked yet. Head back to the audit and choose one — we never guess a model for you."
            : "We couldn't price these lines. Check them over in the audit and try again.",
      };
    }
  }, [lines]);

  React.useEffect(() => {
    if (computed.ok && !trackedRef.current) {
      trackedRef.current = true;
      track("results_viewed");
    }
  }, [computed.ok]);

  async function createShareLink() {
    setCreating(true);
    try {
      const id = await createShareableReport(lines);
      setReportId(id);
      const url = `${window.location.origin}${sharePath(id, lines)}`;
      try {
        await navigator.clipboard.writeText(url);
        toast.success("Shareable link created and copied", { description: url });
      } catch {
        toast.success("Shareable link created", { description: url });
      }
      track("share_link_created");
    } catch {
      toast.error("Couldn't create a shareable link", {
        description: "Your report is safe on this device — check your connection and try again.",
      });
    } finally {
      setCreating(false);
    }
  }

  if (!computed.ok) {
    const isEmpty = computed.error === "empty";
    return (
      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        {isEmpty ? (
          <EmptyState
            eyebrow="No audit yet"
            title="Nothing to itemise — yet."
            description="Describe your workload and we'll price it line by line, or load the sample report to see exactly what an audit looks like."
          >
            <Button asChild size="lg">
              <Link href="/audit">
                <PencilLine aria-hidden /> Audit my LLM bill
              </Link>
            </Button>
            <Button variant="outline" size="lg" onClick={loadSample}>
              <ReceiptText aria-hidden /> Load sample report
            </Button>
          </EmptyState>
        ) : (
          <ErrorState description={computed.error}>
            <Button asChild size="lg">
              <Link href="/audit">
                <PencilLine aria-hidden /> Back to the audit
              </Link>
            </Button>
            <Button variant="outline" size="lg" onClick={loadSample}>
              <ReceiptText aria-hidden /> Load sample report
            </Button>
          </ErrorState>
        )}
      </section>
    );
  }

  return (
    <div>
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pt-8 sm:px-6">
        <p className="text-sm text-muted">
          {reportId ? (
            <>
              Shareable link:{" "}
              <Link
                href={sharePath(reportId, lines)}
                className="font-medium text-green underline decoration-dotted underline-offset-2"
              >
                /r/{reportId}
              </Link>
            </>
          ) : (
            "This report lives on your device until you create a shareable link."
          )}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/audit">
              <PencilLine aria-hidden /> Edit workload
            </Link>
          </Button>
          {!reportId ? (
            <Button onClick={createShareLink} disabled={creating}>
              <Link2 aria-hidden />
              {creating ? "Creating link…" : "Create shareable link"}
            </Button>
          ) : null}
        </div>
      </div>

      <ReportView result={computed.result} lines={lines} reportId={reportId} />
    </div>
  );
}
