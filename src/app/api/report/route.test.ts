import { describe, expect, it } from "vitest";

import { POST } from "./route";

function reportRequest(ip: string): Request {
  return new Request("http://localhost/api/report", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify({
      lines: [
        {
          id: "line-1",
          label: "Support chat",
          modelId: "claude-opus-5-5",
          requestsPerMonth: 40_000,
          avgInputTokens: 1_500,
          avgOutputTokens: 450,
          taskType: "chat",
          quality: "good-enough",
          prefixPercent: 70,
          batchablePercent: 0,
        },
      ],
    }),
  });
}

describe("POST /api/report rate limit", () => {
  it("allows 20 reports/hour/IP, then 429 with retryAfterSeconds", async () => {
    const ip = "203.0.113.77";
    for (let i = 0; i < 20; i += 1) {
      const res = await POST(reportRequest(ip));
      expect(res.status).toBe(201);
    }
    const blocked = await POST(reportRequest(ip));
    expect(blocked.status).toBe(429);
    const body = (await blocked.json()) as { code?: string; retryAfterSeconds?: number };
    expect(body.code).toBe("RATE_LIMITED");
    expect(body.retryAfterSeconds).toBeGreaterThan(0);
    // A different IP is unaffected.
    const other = await POST(reportRequest("203.0.113.78"));
    expect(other.status).toBe(201);
  });
});
