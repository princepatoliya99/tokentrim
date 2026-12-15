# Metrics — TokenTrim

_Instrumentation exists in code (closed event vocabulary, first-party). No production numbers exist yet; targets below are planning assumptions, not results._

## North Star metric

**Sales-Qualified Reports per week** — completed audit reports whose total saving is over $1,000/month, counted per week.

Why this one: raw report count rewards hobby workloads that will never buy anything; signups reward curiosity. A sales-qualified report means a real spender saw a saving large enough to justify a call — it is the closest free-tool event to revenue (see `UNIT_ECONOMICS.md`: roughly 22/week sustained, at assumed conversion rates, is the $1M ARR path). Qualification is computed server-side from the deterministic engine, so it cannot be gamed by inflating savings.

## Three input metrics

1. **Audit completion rate** — reports created ÷ audits started. Guards the describe → review → report funnel; the review step (correcting inferred fields) is the suspected drop-off, so a falling completion rate points at intake quality first.
2. **Qualified share** — sales-qualified reports ÷ all reports. Guards audience quality: if traffic grows but qualified share collapses, we are reaching people whose bills are too small to matter, and distribution should shift up-market rather than louder.
3. **Share rate** — share clicks (and shared-report views) ÷ reports created. Guards the growth loop: the receipt is designed to be forwarded at the moment of surprise, and each shared report is free, high-intent distribution.

Diagnostics: intake fallback rate, inferred-field corrections, CTA/lead rate by band, notify signups, LLM spend vs the $2 cap.

## Instrumentation

First-party events only, from a closed vocabulary shared by client and server (`src/lib/analytics.ts`); arbitrary strings cannot enter the events table, and props carry no PII (server strips long/nested values). Events:

`page_view`, `intake_started`, `intake_submitted`, `intake_fallback_manual`, `manual_started`, `report_created`, `report_viewed`, `whatif_changed`, `share_clicked`, `lead_submitted`, `notify_submitted`, `booking_clicked`.

Useful props: saving band on `report_created` (qualified / mid / efficient — band, not exact dollars), intake mode (demo vs LLM), fallback reason. In demo mode events land in the in-memory store; with Supabase keys they persist in the `events` table. Qualification for leads is always recomputed server-side, never trusted from event props.

## The pivot number

**If, after 200 completed reports from the target audience, fewer than 5% are sales-qualified (saving >$1,000/mo), pivot.** That result would mean one of three things, in order of likelihood: the audience's spend is too small (shift distribution up-market and into the invoice channel), real-world savings are smaller than the model assumes (re-examine tiers/assumptions against what users actually switch to), or the qualified threshold is wrong for the segment reached (test a lower call threshold with a lighter-touch offer). What not to do at that number: buy traffic or inflate savings. Conversely, if qualified share is healthy (≥10%) but completion rate is under 30%, the product — not the market — is the problem, and intake/review fixes come before any more distribution.
