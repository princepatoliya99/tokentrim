import { describe, expect, it } from "vitest";

import { MemorySpendBackend, SpendLedger } from "./spend-ledger";

describe("SpendLedger", () => {
  it("denies a reservation that would exceed the $2/day cap", async () => {
    const ledger = new SpendLedger(new MemorySpendBackend(), 2);
    const first = await ledger.reserve(1.5);
    expect(first.ok).toBe(true);
    const denied = await ledger.reserve(0.6);
    expect(denied.ok).toBe(false);
    expect(denied.reservation).toBeNull();
    // The denied reservation was rolled back, not left on the books.
    expect(await ledger.spentToday()).toBeCloseTo(1.5);
  });

  it("settle adjusts to actual cost and settling 0 releases", async () => {
    const ledger = new SpendLedger(new MemorySpendBackend(), 2);
    const a = await ledger.reserve(0.5);
    await ledger.settle(a.reservation!, 0.1);
    expect(await ledger.spentToday()).toBeCloseTo(0.1);

    const b = await ledger.reserve(0.5);
    await ledger.settle(b.reservation!, 0); // provider failed before billing
    expect(await ledger.spentToday()).toBeCloseTo(0.1);
  });

  it("tracks spend per UTC day (injected clock)", async () => {
    let now = new Date("2026-12-16T23:59:00Z");
    const ledger = new SpendLedger(new MemorySpendBackend(), 2, () => now);
    expect((await ledger.reserve(2)).ok).toBe(true);
    expect((await ledger.reserve(0.01)).ok).toBe(false);
    now = new Date("2026-12-17T00:01:00Z");
    expect((await ledger.reserve(0.01)).ok).toBe(true);
    expect(await ledger.spentToday()).toBeCloseTo(0.01);
  });
});
