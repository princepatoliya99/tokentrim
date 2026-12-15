/**
 * Single home for money/number formatting. All money renders in mono with
 * tabular-nums via the `.money` class (see globals.css).
 */

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const usdWhole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const usdCompact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

const plainCompact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** $1,234.56 — exact cents for receipt line items. */
export function formatMoney(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return usd.format(value);
}

/** $1,235 — headline numbers where cents are noise. */
export function formatMoneyWhole(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return usdWhole.format(value);
}

/** $1.2K / $3.4M — chart axes and tight spaces. */
export function formatMoneyCompact(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return usdCompact.format(value);
}

/** 40K, 1.2M — request/token volumes. */
export function formatCompact(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return plainCompact.format(value);
}

/** 83.8% — one decimal, no trailing noise. */
export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return `${value.toFixed(1)}%`;
}
