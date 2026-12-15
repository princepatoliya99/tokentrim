import { describe, expect, it } from "vitest";

import { calculateReport } from "@/lib/engine";
import type { WorkloadLineInput } from "@/lib/types";
import { decodeShareData, encodeShareData, reportFromShareData } from "./report-token";
import {
  getPublicReport,
  recordEvent,
  saveLead,
  saveNotify,
  saveReport,
  storageMode,
} from "./store";

const LINES: WorkloadLineInput[] = [
  {
    id: "line-1",
    label: "support bot",
    modelId: "claude-sonnet-5-5",
    requestsPerMonth: 40_000,
    avgInputTokens: 2000,
    avgOutputTokens: 400,
    taskType: "chat",
    quality: "good-enough",
    prefixPercent: 60,
    batchablePercent: 0,
  },
];

describe("store (memory/demo mode, zero env)", () => {
  it("reports memory storage when Supabase env is absent", () => {
    expect(storageMode()).toBe("memory");
  });

  it("saves and reads back a public report without any lead PII", async () => {
    const result = calculateReport(LINES);
    const stored = await saveReport(LINES, result);
    expect(stored.id).toHaveLength(12);

    await saveLead({
      email: "person@example.com",
      reportId: stored.id,
      qualified: false,
      website: "",
    });
    await saveNotify({ email: "person@example.com", reportId: stored.id, website: "" });
    await recordEvent("report_viewed", { band: result.band });

    const fetched = await getPublicReport(stored.id);
    expect(fetched?.result.savingMonthly).toBeCloseTo(result.savingMonthly);
    expect(JSON.stringify(fetched)).not.toContain("person@example.com");
    expect(await getPublicReport("doesnotexist1")).toBeNull();
  });
});

describe("share-data stateless fallback", () => {
  it("round-trips lines and recomputes identical numbers", () => {
    const encoded = encodeShareData(LINES);
    expect(decodeShareData(encoded)).toEqual(LINES);
    const rebuilt = reportFromShareData("unknownid123", encoded);
    expect(rebuilt?.result.savingMonthly).toBeCloseTo(calculateReport(LINES).savingMonthly);
  });

  it("rejects malformed share data", () => {
    expect(decodeShareData("not-base64-json!!")).toBeNull();
    expect(decodeShareData(null)).toBeNull();
    expect(reportFromShareData("x", "aGVsbG8")).toBeNull();
  });
});
