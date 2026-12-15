import { beforeEach, describe, expect, it } from "vitest";

import { getModel } from "@/lib/data/models";

import { SAMPLE_LINES, sampleDescribeText } from "./sample";
import { MAX_LINES, useAuditStore } from "./use-audit-store";

describe("useAuditStore", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAuditStore.getState().resetAll();
  });

  it("starts with one sensible line", () => {
    const { lines, mode, reportId } = useAuditStore.getState();
    expect(lines).toHaveLength(1);
    expect(getModel(lines[0]?.modelId ?? "")).toBeDefined();
    expect(lines[0]?.requestsPerMonth).toBeGreaterThan(0);
    expect(mode).toBe("describe");
    expect(reportId).toBeNull();
  });

  it("loadSample loads the two sample lines with real registry models", () => {
    useAuditStore.getState().loadSample();
    const state = useAuditStore.getState();
    expect(state.lines).toHaveLength(2);
    expect(state.lines[0]?.requestsPerMonth).toBe(40_000);
    expect(state.lines[1]?.requestsPerMonth).toBe(200_000);
    expect(state.lines[1]?.taskType).toBe("classification-extraction");
    for (const line of state.lines) {
      expect(getModel(line.modelId), line.modelId).toBeDefined();
    }
    expect(state.describeText).toBe(sampleDescribeText);
    // Sample lines are cloned, not aliased to the module constant.
    state.updateLine(state.lines[0]?.id ?? "", { label: "Changed" });
    expect(SAMPLE_LINES[0]?.label).not.toBe("Changed");
  });

  it("resetAll returns to the default single line and clears report state", () => {
    const store = useAuditStore.getState();
    store.loadSample();
    store.setReportId("abc123");
    store.setDescribeText("something");
    store.resetAll();
    const state = useAuditStore.getState();
    expect(state.lines).toHaveLength(1);
    expect(state.describeText).toBe("");
    expect(state.inferredByLineId).toEqual({});
    expect(state.reportId).toBeNull();
  });

  it("persists to localStorage under tokentrim-audit", () => {
    useAuditStore.getState().loadSample();
    useAuditStore.getState().setMode("manual");
    const raw = window.localStorage.getItem("tokentrim-audit");
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw ?? "{}") as {
      state: { lines: unknown[]; mode: string };
    };
    expect(parsed.state.lines).toHaveLength(2);
    expect(parsed.state.mode).toBe("manual");
  });

  it("rehydrates persisted lines (reload restore)", async () => {
    useAuditStore.getState().loadSample();
    useAuditStore.getState().setDescribeText("kept across reload");
    // Simulate a fresh page load reading the same storage.
    await useAuditStore.persist.rehydrate();
    const state = useAuditStore.getState();
    expect(state.lines).toHaveLength(2);
    expect(state.describeText).toBe("kept across reload");
  });

  it("add / duplicate / move / remove behave and respect the 10-line cap", () => {
    const store = useAuditStore.getState();
    store.loadSample();
    const [first, second] = useAuditStore.getState().lines;
    store.moveLine(second?.id ?? "", -1);
    expect(useAuditStore.getState().lines[0]?.id).toBe(second?.id);
    store.moveLine(second?.id ?? "", "down");
    expect(useAuditStore.getState().lines[0]?.id).toBe(first?.id);

    store.duplicateLine(first?.id ?? "");
    expect(useAuditStore.getState().lines).toHaveLength(3);
    expect(useAuditStore.getState().lines[1]?.label).toContain("(copy)");

    store.removeLine(useAuditStore.getState().lines[1]?.id ?? "");
    expect(useAuditStore.getState().lines).toHaveLength(2);

    for (let i = 0; i < MAX_LINES + 3; i += 1) store.addLine();
    expect(useAuditStore.getState().lines).toHaveLength(MAX_LINES);
  });

  it("removing the last line resets to one fresh line instead of zero", () => {
    const store = useAuditStore.getState();
    const only = useAuditStore.getState().lines[0];
    store.removeLine(only?.id ?? "");
    expect(useAuditStore.getState().lines).toHaveLength(1);
    expect(useAuditStore.getState().lines[0]?.id).not.toBe(only?.id);
  });

  it("editing lines clears a stale reportId", () => {
    const store = useAuditStore.getState();
    store.setReportId("r1");
    const line = useAuditStore.getState().lines[0];
    store.updateLine(line?.id ?? "", { requestsPerMonth: 123 });
    expect(useAuditStore.getState().reportId).toBeNull();
    expect(useAuditStore.getState().lines[0]?.requestsPerMonth).toBe(123);
  });
});
