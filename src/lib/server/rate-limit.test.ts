import { describe, expect, it } from "vitest";

import { SlidingWindowRateLimiter, checkRateLimit } from "./rate-limit";

const RULES = [
  { name: "hour", limit: 5, windowSeconds: 3600 },
  { name: "day", limit: 15, windowSeconds: 86400 },
] as const;

describe("SlidingWindowRateLimiter", () => {
  it("allows up to the limit, then blocks with a retry delay", () => {
    let now = 1_000_000;
    const limiter = new SlidingWindowRateLimiter(() => now);
    for (let i = 0; i < 5; i += 1) {
      expect(limiter.check("ip-1", RULES).allowed).toBe(true);
      now += 1000;
    }
    const blocked = limiter.check("ip-1", RULES);
    expect(blocked.allowed).toBe(false);
    expect(blocked.blockedBy).toBe("hour");
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    // A different key is unaffected.
    expect(limiter.check("ip-2", RULES).allowed).toBe(true);
  });

  it("resets as the window slides (injected clock)", () => {
    let now = 0;
    const limiter = new SlidingWindowRateLimiter(() => now);
    for (let i = 0; i < 5; i += 1) limiter.check("ip", RULES);
    expect(limiter.check("ip", RULES).allowed).toBe(false);
    now += 3601 * 1000; // just past the hour window
    expect(limiter.check("ip", RULES).allowed).toBe(true);
  });

  it("enforces the tighter of multiple rules (daily cap)", () => {
    let now = 0;
    const limiter = new SlidingWindowRateLimiter(() => now);
    // 5/hour: spread 15 requests over 3 hours, then the day rule bites.
    for (let i = 0; i < 15; i += 1) {
      expect(limiter.check("ip", RULES).allowed).toBe(true);
      now += 13 * 60 * 1000;
    }
    const blocked = limiter.check("ip", RULES);
    expect(blocked.allowed).toBe(false);
    expect(blocked.blockedBy).toBe("day");
  });

  it("checkRateLimit works in memory mode (no Upstash env in tests)", async () => {
    const key = `test-${Math.random()}`;
    const rules = [{ name: "test-minute", limit: 2, windowSeconds: 60 }];
    expect((await checkRateLimit(key, rules)).allowed).toBe(true);
    expect((await checkRateLimit(key, rules)).allowed).toBe(true);
    expect((await checkRateLimit(key, rules)).allowed).toBe(false);
  });
});
