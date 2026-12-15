/**
 * Minimal first-party analytics: a closed event vocabulary shared by
 * the client helper and POST /api/events validation, so arbitrary
 * strings can never land in the events table.
 *
 * Client use: `trackEvent("report_created", { band: "qualified" })`.
 * Fire-and-forget with keepalive; never throws, never blocks UI.
 * Do not send PII in props — the server also strips long/nested values.
 */

export const EVENT_NAMES = [
  "page_view",
  "intake_started",
  "intake_submitted",
  "intake_fallback_manual",
  "manual_started",
  "report_created",
  "report_viewed",
  "whatif_changed",
  "share_clicked",
  "lead_submitted",
  "notify_submitted",
  "booking_clicked",
] as const;

export type EventName = (typeof EVENT_NAMES)[number];

export type AnalyticsProps = Record<string, string | number | boolean | null>;

export function isEventName(value: unknown): value is EventName {
  return typeof value === "string" && (EVENT_NAMES as readonly string[]).includes(value);
}

export function trackEvent(name: EventName, props: AnalyticsProps = {}): void {
  if (typeof window === "undefined") return;
  try {
    void fetch("/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, props }),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Analytics must never break the product.
  }
}
