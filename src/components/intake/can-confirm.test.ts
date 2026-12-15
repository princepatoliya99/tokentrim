import { describe, expect, it } from "vitest";

import { SAMPLE_LINES } from "@/lib/store/sample";
import type { WorkloadLineInput } from "@/lib/types";

import { canConfirm, confirmBlockers, lineErrors } from "./can-confirm";

const validLine: WorkloadLineInput = { ...SAMPLE_LINES[0] } as WorkloadLineInput;

describe("canConfirm (review gating)", () => {
  it("allows the sample lines", () => {
    expect(canConfirm(SAMPLE_LINES)).toBe(true);
    expect(confirmBlockers(SAMPLE_LINES)).toEqual([]);
  });

  it("blocks an unmapped model until the user picks one", () => {
    const line = { ...validLine, modelId: "" };
    expect(canConfirm([line])).toBe(false);
    expect(lineErrors(line).modelId).toMatch(/pick the model/i);
  });

  it("blocks a modelId that is not in the registry", () => {
    const line = { ...validLine, modelId: "gpt-99-does-not-exist" };
    expect(canConfirm([line])).toBe(false);
    expect(lineErrors(line).modelId).toBeTruthy();
  });

  it("blocks out-of-range numbers and blank labels", () => {
    expect(canConfirm([{ ...validLine, label: "  " }])).toBe(false);
    expect(canConfirm([{ ...validLine, requestsPerMonth: -1 }])).toBe(false);
    expect(canConfirm([{ ...validLine, avgInputTokens: 3_000_000 }])).toBe(false);
    expect(canConfirm([{ ...validLine, prefixPercent: 101 }])).toBe(false);
    expect(canConfirm([{ ...validLine, batchablePercent: Number.NaN }])).toBe(false);
  });

  it("blocks zero lines and more than ten lines", () => {
    expect(canConfirm([])).toBe(false);
    const eleven = Array.from({ length: 11 }, (_, i) => ({
      ...validLine,
      id: `line-${i}`,
    }));
    expect(canConfirm(eleven)).toBe(false);
    expect(canConfirm(eleven.slice(0, 10))).toBe(true);
  });

  it("one bad line blocks the whole confirm, with a named blocker", () => {
    const bad = { ...SAMPLE_LINES[1], modelId: "" } as WorkloadLineInput;
    expect(canConfirm([validLine, bad])).toBe(false);
    expect(confirmBlockers([validLine, bad]).join(" ")).toContain(bad.label);
  });
});
