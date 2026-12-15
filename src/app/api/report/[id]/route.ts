/**
 * GET /api/report/[id] — public report JSON. Contains workload lines
 * and engine results only; lead PII lives in a separate table and is
 * never joined in (see src/lib/server/store.ts).
 */

import { NextResponse } from "next/server";

import { jsonError } from "@/lib/server/http";
import { reportFromShareData } from "@/lib/server/report-token";
import { getPublicReport } from "@/lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ID_RE = /^[A-Za-z0-9_-]{6,32}$/;

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ID_RE.test(id)) {
    return jsonError(404, "REPORT_NOT_FOUND", "Report not found.");
  }
  const shareData = new URL(request.url).searchParams.get("d");
  const report = (await getPublicReport(id)) ?? reportFromShareData(id, shareData);
  if (!report) {
    return jsonError(404, "REPORT_NOT_FOUND", "Report not found.");
  }
  return NextResponse.json(
    { id: report.id, createdAt: report.createdAt, lines: report.lines, result: report.result },
    {
      headers: {
        // Reports are immutable once created.
        "cache-control": "public, max-age=3600, s-maxage=3600",
      },
    },
  );
}
