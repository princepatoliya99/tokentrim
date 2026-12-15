import { describe, expect, it } from "vitest";

import { getModel } from "@/lib/data/models";
import { buildWorkloadLines, decideIntakeMode, estimateIntakeCostUsd } from "./provider";

describe("decideIntakeMode (intake fallback logic)", () => {
  it("AI_ENABLED=false disables intake even with a key", () => {
    expect(decideIntakeMode({ aiEnabled: false, hasApiKey: true })).toBe("disabled");
    expect(decideIntakeMode({ aiEnabled: false, hasApiKey: false })).toBe("disabled");
  });

  it("no key means demo mode; key means real LLM", () => {
    expect(decideIntakeMode({ aiEnabled: true, hasApiKey: false })).toBe("demo");
    expect(decideIntakeMode({ aiEnabled: true, hasApiKey: true })).toBe("llm");
  });
});

describe("buildWorkloadLines", () => {
  it("maps model names, flags inferred fields, defaults unknown models with a warning", () => {
    const built = buildWorkloadLines({
      lines: [
        {
          label: "support bot",
          modelName: "Claude Sonnet",
          modelId: null,
          requestsPerMonth: 40_000,
          avgInputTokens: 2000,
          avgOutputTokens: 400,
          taskType: "chat",
          quality: "good-enough",
          prefixPercent: 60,
          batchablePercent: 0,
          inferredFields: ["avgInputTokens", "prefixPercent"],
        },
        {
          label: "mystery workload",
          modelName: "some frontier model",
          modelId: "not-a-real-model",
          requestsPerMonth: 1000,
          avgInputTokens: 1000,
          avgOutputTokens: 200,
          taskType: "summarisation",
          quality: "good-enough",
          prefixPercent: 0,
          batchablePercent: 50,
          inferredFields: [],
        },
      ],
      warnings: [],
    });

    expect(built.lines).toHaveLength(2);
    const [first, second] = built.lines;
    expect(getModel(first!.modelId)?.name.toLowerCase()).toContain("sonnet");
    expect(built.inferredByLineId[first!.id]).toContain("modelId");
    expect(built.inferredByLineId[first!.id]).toContain("prefixPercent");
    // Unknown model -> valid catalogue default, flagged + warned.
    expect(getModel(second!.modelId)).toBeDefined();
    expect(built.inferredByLineId[second!.id]).toContain("modelId");
    expect(built.warnings.some((warning) => warning.includes("mystery workload"))).toBe(true);
  });

  it("keeps a catalogue-valid modelId without forcing it inferred", () => {
    const built = buildWorkloadLines({
      lines: [
        {
          label: "tagging",
          modelName: null,
          modelId: "claude-haiku-5-5",
          requestsPerMonth: 5000,
          avgInputTokens: 800,
          avgOutputTokens: 100,
          taskType: "classification-extraction",
          quality: "cheapest-that-works",
          prefixPercent: 0,
          batchablePercent: 90,
          inferredFields: ["batchablePercent"],
        },
      ],
      warnings: [],
    });
    expect(built.lines[0]?.modelId).toBe("claude-haiku-5-5");
    expect(built.inferredByLineId[built.lines[0]!.id]).not.toContain("modelId");
  });
});

describe("estimateIntakeCostUsd", () => {
  it("is positive, grows with input, and stays far under the $2 cap per call", () => {
    const short = estimateIntakeCostUsd("support bot 40k/month");
    const long = estimateIntakeCostUsd("x".repeat(1500));
    expect(short).toBeGreaterThan(0);
    expect(long).toBeGreaterThan(short);
    expect(long).toBeLessThan(0.05);
  });
});
