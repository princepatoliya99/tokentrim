/**
 * Global daily LLM spend ledger — the hard $2/day cap (env
 * LLM_DAILY_BUDGET_USD, itself capped at $5 by env validation;
 * docs/DECISIONS.md D-2).
 *
 * Flow per intake call:
 *   1. `reserve(estimatedUsd)` before the provider call. If the
 *      reservation would push today's total over the cap it is denied
 *      and the route falls back to the manual form — the provider is
 *      never called.
 *   2. `settle(reservation, actualUsd)` after the call adjusts the
 *      ledger by (actual - reserved); settling with 0 releases a
 *      reservation for a call that failed before billing.
 *
 * Backend: Upstash Redis (atomic INCRBYFLOAT) when configured, else an
 * in-memory per-day counter on globalThis (demo mode, per-instance).
 * The `spend_ledger` Supabase table exists for durable accounting if
 * this is later moved there; Redis/memory is the enforcement path
 * because reserve must be atomic.
 */

import { Redis } from "@upstash/redis";

import { env } from "@/lib/env";
import { logEvent } from "./http";

export interface SpendReservation {
  day: string;
  reservedUsd: number;
}

export interface ReserveResult {
  ok: boolean;
  reservation: SpendReservation | null;
  spentUsd: number;
  capUsd: number;
}

/** Storage primitive: atomically add `deltaUsd` to a day, return new total. */
export interface SpendBackend {
  add(day: string, deltaUsd: number): Promise<number>;
  total(day: string): Promise<number>;
}

export class MemorySpendBackend implements SpendBackend {
  private readonly days = new Map<string, number>();

  async add(day: string, deltaUsd: number): Promise<number> {
    const next = Math.max(0, (this.days.get(day) ?? 0) + deltaUsd);
    this.days.set(day, next);
    return next;
  }

  async total(day: string): Promise<number> {
    return this.days.get(day) ?? 0;
  }
}

class UpstashSpendBackend implements SpendBackend {
  private readonly redis: Redis;

  constructor(url: string, token: string) {
    this.redis = new Redis({ url, token });
  }

  private key(day: string): string {
    return `tokentrim:spend:${day}`;
  }

  async add(day: string, deltaUsd: number): Promise<number> {
    const total = await this.redis.incrbyfloat(this.key(day), deltaUsd);
    // Keep two days so "today" survives timezone edges; harmless after.
    await this.redis.expire(this.key(day), 48 * 60 * 60);
    return total;
  }

  async total(day: string): Promise<number> {
    const value = await this.redis.get<number>(this.key(day));
    return typeof value === "number" ? value : 0;
  }
}

export function utcDay(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export class SpendLedger {
  constructor(
    private readonly backend: SpendBackend,
    private readonly capUsd: number,
    private readonly now: () => Date = () => new Date(),
  ) {}

  get cap(): number {
    return this.capUsd;
  }

  async spentToday(): Promise<number> {
    return this.backend.total(utcDay(this.now()));
  }

  /**
   * Reserve estimated cost. The estimate is added first and rolled
   * back if it breaches the cap, which keeps concurrent reservations
   * from both slipping under the limit.
   */
  async reserve(estimatedUsd: number): Promise<ReserveResult> {
    const day = utcDay(this.now());
    const amount = Math.max(0, estimatedUsd);
    const total = await this.backend.add(day, amount);
    if (total > this.capUsd) {
      const rolledBack = await this.backend.add(day, -amount);
      return { ok: false, reservation: null, spentUsd: rolledBack, capUsd: this.capUsd };
    }
    return {
      ok: true,
      reservation: { day, reservedUsd: amount },
      spentUsd: total,
      capUsd: this.capUsd,
    };
  }

  /** Adjust a reservation to the actual estimated cost (0 = release). */
  async settle(reservation: SpendReservation, actualUsd: number): Promise<number> {
    const delta = Math.max(0, actualUsd) - reservation.reservedUsd;
    if (delta === 0) return this.backend.total(reservation.day);
    return this.backend.add(reservation.day, delta);
  }
}

/* ------------------------------------------------------------------ */
/* Singleton used by routes                                            */
/* ------------------------------------------------------------------ */

interface SpendGlobals {
  __tokentrimSpendLedger?: SpendLedger;
  __tokentrimMemorySpendBackend?: MemorySpendBackend;
}

export function getSpendLedger(): SpendLedger {
  const globals = globalThis as SpendGlobals;
  if (!globals.__tokentrimSpendLedger) {
    let backend: SpendBackend;
    if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
      backend = new UpstashSpendBackend(env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN);
    } else {
      globals.__tokentrimMemorySpendBackend ??= new MemorySpendBackend();
      backend = globals.__tokentrimMemorySpendBackend;
      logEvent("info", "spend_ledger_memory_mode", { capUsd: env.LLM_DAILY_BUDGET_USD });
    }
    globals.__tokentrimSpendLedger = new SpendLedger(backend, env.LLM_DAILY_BUDGET_USD);
  }
  return globals.__tokentrimSpendLedger;
}
