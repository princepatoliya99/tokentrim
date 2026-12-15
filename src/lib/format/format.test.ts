import { describe, expect, it } from "vitest";

import {
  formatCompact,
  formatMoney,
  formatMoneyCompact,
  formatMoneyWhole,
  formatPercent,
} from "./index";

describe("format helpers", () => {
  it("formats money with cents and thousands separators", () => {
    expect(formatMoney(6000)).toBe("$6,000.00");
    expect(formatMoney(972.36)).toBe("$972.36");
  });

  it("formats whole and compact money for headlines and axes", () => {
    expect(formatMoneyWhole(60331.68)).toBe("$60,332");
    expect(formatMoneyCompact(1200)).toBe("$1.2K");
  });

  it("formats volumes and percentages", () => {
    expect(formatCompact(40000)).toBe("40K");
    expect(formatPercent(83.79)).toBe("83.8%");
  });

  it("never renders NaN/Infinity to users", () => {
    expect(formatMoney(Number.NaN)).toBe("—");
    expect(formatPercent(Number.POSITIVE_INFINITY)).toBe("—");
  });
});
