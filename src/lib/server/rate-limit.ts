/**
 * Per-key sliding-window rate limiting.
 *
 * Backend selection:
 * - Upstash Redis when UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 *   are set (durable across serverless instances).
 * - Otherwise an in-memory sliding window on globalThis (demo mode;
 *   per-instance only, resets on redeploy — acceptable for a free tool,
 *   and the reason production should configure Upstash).
 *
 * `SlidingWindowRateLimiter` is the pure, clock-injectable core used by
 * the in-memory backend and by unit tests. `checkRateLimit` is the
 * async entry point route handlers call.
 */

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import { env } from "@/lib/env";
import { logEvent } from "./http";

export interface RateLimitRule {
  /** Max requests allowed inside the window. */
  limit: number;
  /** Window length in seconds. */
  windowSeconds: number;
  /** Short name for logs / debugging, e.g. "intake-hour". */
  name: string;
}

export interface RateLimitResult {
  allowed: boolean;
  /** Rule that blocked the request, when blocked. */
  blockedBy: string | null;
  /** Seconds until the oldest in-window request ages out (when blocked). */
  retryAfterSeconds: number | null;
  /** Tightest remaining allowance across rules, after this request. */
  remaining: number;
}

/**
 * Pure sliding-window limiter. A request is recorded only when allowed,
 * so blocked retries do not extend their own lockout.
 */
export class SlidingWindowRateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(private readonly now: () => number = Date.now) {}

  check(key: string, rules: readonly RateLimitRule[]): RateLimitResult {
    const nowMs = this.now();
    const maxWindowMs = Math.max(...rules.map((rule) => rule.windowSeconds * 1000));
    const existing = (this.hits.get(key) ?? []).filter((t) => nowMs - t < maxWindowMs);

    let remaining = Number.POSITIVE_INFINITY;
    for (const rule of rules) {
      const windowMs = rule.windowSeconds * 1000;
      const inWindow = existing.filter((t) => nowMs - t < windowMs);
      if (inWindow.length >= rule.limit) {
        const oldest = inWindow[0] ?? nowMs;
        this.hits.set(key, existing);
        return {
          allowed: false,
          blockedBy: rule.name,
          retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000)),
          remaining: 0,
        };
      }
      remaining = Math.min(remaining, rule.limit - inWindow.length - 1);
    }

    existing.push(nowMs);
    this.hits.set(key, existing);
    return {
      allowed: true,
      blockedBy: null,
      retryAfterSeconds: null,
      remaining: Number.isFinite(remaining) ? remaining : 0,
    };
  }

  /** Test/maintenance helper: forget all recorded hits. */
  reset(): void {
    this.hits.clear();
  }
}

/* ------------------------------------------------------------------ */
/* Backends                                                            */
/* ------------------------------------------------------------------ */

interface RateLimitGlobals {
  __tokentrimRateLimiter?: SlidingWindowRateLimiter;
  __tokentrimUpstashLimiters?: Map<string, Ratelimit>;
}

function memoryLimiter(): SlidingWindowRateLimiter {
  const globals = globalThis as RateLimitGlobals;
  globals.__tokentrimRateLimiter ??= new SlidingWindowRateLimiter();
  return globals.__tokentrimRateLimiter;
}

function upstashConfigured(): boolean {
  return Boolean(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN);
}

function upstashLimiter(rule: RateLimitRule): Ratelimit {
  const globals = globalThis as RateLimitGlobals;
  globals.__tokentrimUpstashLimiters ??= new Map();
  const cacheKey = `${rule.name}:${rule.limit}:${rule.windowSeconds}`;
  let limiter = globals.__tokentrimUpstashLimiters.get(cacheKey);
  if (!limiter) {
    limiter = new Ratelimit({
      redis: new Redis({
        url: env.UPSTASH_REDIS_REST_URL as string,
        token: env.UPSTASH_REDIS_REST_TOKEN as string,
      }),
      limiter: Ratelimit.slidingWindow(rule.limit, `${rule.windowSeconds} s`),
      prefix: `tokentrim:rl:${rule.name}`,
      analytics: false,
    });
    globals.__tokentrimUpstashLimiters.set(cacheKey, limiter);
  }
  return limiter;
}

/**
 * Check (and, when allowed, record) one request for `key` against every
 * rule. Falls back to the in-memory limiter if Upstash errors, so a
 * Redis outage degrades protection instead of breaking the endpoint.
 */
export async function checkRateLimit(
  key: string,
  rules: readonly RateLimitRule[],
): Promise<RateLimitResult> {
  if (!upstashConfigured()) {
    return memoryLimiter().check(key, rules);
  }
  try {
    let remaining = Number.POSITIVE_INFINITY;
    for (const rule of rules) {
      const result = await upstashLimiter(rule).limit(key);
      if (!result.success) {
        return {
          allowed: false,
          blockedBy: rule.name,
          retryAfterSeconds: Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
          remaining: 0,
        };
      }
      remaining = Math.min(remaining, result.remaining);
    }
    return {
      allowed: true,
      blockedBy: null,
      retryAfterSeconds: null,
      remaining: Number.isFinite(remaining) ? remaining : 0,
    };
  } catch (error) {
    logEvent("warn", "rate_limit_upstash_fallback", {
      message: error instanceof Error ? error.message.slice(0, 200) : "unknown",
    });
    return memoryLimiter().check(key, rules);
  }
}
