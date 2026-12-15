import { describe, expect, it } from "vitest";

import { parseDemoIntake } from "./demo-parser";

describe("parseDemoIntake", () => {
  it("parses the support-bot example into 2 lines with inferred flags", () => {
    const result = parseDemoIntake(
      "We run a support bot on GPT-4-class handling 40k requests a month with a long system prompt. " +
        "We also do nightly classification tagging, 200k requests/month on Claude Sonnet.",
    );
    expect(result.demo).toBe(true);
    expect(result.lines).toHaveLength(2);

    const [support, tagging] = result.lines;
    expect(support?.taskType).toBe("chat");
    expect(support?.requestsPerMonth).toBe(40_000);
    expect(support?.modelName?.toLowerCase()).toContain("gpt");
    expect(support?.modelId).not.toBeNull();
    // Long system prompt -> 60% repeated prefix, marked inferred.
    expect(support?.prefixPercent).toBe(60);
    expect(support?.inferredFields).toContain("prefixPercent");
    expect(support?.inferredFields).toContain("avgInputTokens");
    expect(support?.inferredFields).toContain("modelId");

    expect(tagging?.taskType).toBe("classification-extraction");
    expect(tagging?.requestsPerMonth).toBe(200_000);
    expect(tagging?.modelName?.toLowerCase()).toContain("sonnet");
    // Nightly -> 90% batchable, marked inferred.
    expect(tagging?.batchablePercent).toBe(90);
    expect(tagging?.inferredFields).toContain("batchablePercent");
  });

  it("converts daily volumes and reads stated token counts", () => {
    const result = parseDemoIntake(
      "Summarisation of support tickets on Gemini Flash, 1,000 requests per day, about 4000 input tokens and 300 output tokens each.",
    );
    const [line] = result.lines;
    expect(line?.taskType).toBe("summarisation");
    expect(line?.requestsPerMonth).toBe(30_000);
    expect(line?.avgInputTokens).toBe(4000);
    expect(line?.avgOutputTokens).toBe(300);
    expect(line?.inferredFields).not.toContain("avgInputTokens");
  });

  it("never dead-ends: vague text still yields one fully-inferred line", () => {
    const result = parseDemoIntake("we use some AI stuff for our product");
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0]?.inferredFields).toContain("requestsPerMonth");
    expect(result.warnings.length).toBeGreaterThan(0);
  });
});
