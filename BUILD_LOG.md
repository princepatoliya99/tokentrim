# Build Log

One entry per day. Honest entries only — never backdate, never present a
plan as something that already happened. PP is submitting in 1–2 days
(17–18 Dec), so this log will not fabricate six days: Day 1 below is
factual, the following entries are labelled drafts PP must convert to
what he actually does each day (or delete), with real hours.

## Day 1 — 2026-12-16

**Hours worked:** _PLACEHOLDER — PP: fill in your real hours for today before submitting._
**Shipped today:** Planning docs first (PRD, SRS, project plan, 15 Mermaid diagrams), then Phase 0 foundation (Next.js 16 + TypeScript strict, Tailwind v4 receipt design system, base components, theme toggle, `/design` preview, CI, submission-file templates; lint/typecheck/test/build green). PP then clarified submission is 17–18 Dec (not urgent; superseding the 21 Dec plan), and overrode the phase-by-phase stop-points in favour of one whole-app AI-assisted build, reviewed and committed in logical chunks across 16–18 Dec: model registry + pricing sources (21 models), deterministic cost engine (downgrade XOR routing → caching → batch → committed 20%), manual + plain-English intake with labelled demo parser and real LLM path, results receipt with waterfall/what-if, share links + OG images, lead capture with saving-band CTAs, Supabase schema + RLS, rate limiting + $2/day LLM spend cap, tests, and the submission docs. Demo mode runs with zero env vars.
**Learned:** Spec-first paid off — the lever double-count risk and the LLM spend cap were caught on paper, not in production. Lint rules (setState-in-effect, `<a>` vs `Link`) and computed colour-contrast ratios caught real problems early. A zero-env demo mode makes the whole app reviewable without accounts, at the cost of non-durable share links.
**Stuck on:** 10 of 21 model prices still todo-verify; no customer conversations completed yet; deploy + screenshots + demo video still to do before submitting 17–18 Dec. _PLACEHOLDER — PP: add anything else you personally got stuck on._
**Tomorrow:** Review and commit intake/results/backend chunks (see `docs/COMMIT_PLAN.md`), deploy, start customer conversations. Draft entries below map to those chunks — keep only what actually happens, with real hours.

---

## DRAFT — following days (not completed work yet)

Submission is planned for 17–18 Dec 2026. The entries below are **labelled drafts mapped to the commit chunks in `docs/COMMIT_PLAN.md`**, to be edited into honest entries **only for work actually done that day**, with real hours and real dates. Delete any day that does not happen; never backdate.

### DRAFT Day 2 — 2026-12-17 (intake + results + backend review/commit, deploy)

**Hours worked:** _DRAFT — fill in real hours or delete._
**Shipped today:** _DRAFT — e.g. reviewed/committed chunks 4–6, deployed to Vercel (zero-env first), incognito checks, outreach for customer conversations sent. Edit to what you actually did._
**Learned:** _DRAFT_
**Stuck on:** _DRAFT_
**Tomorrow:** _DRAFT_

### DRAFT Day 3 — 2026-12-18 (docs, screenshots, video, submit)

**Hours worked:** _DRAFT_
**Shipped today:** _DRAFT — e.g. final doc pass in own words, screenshots + demo video, final test/Lighthouse run, submission form. Edit to reality._
**Learned:** _DRAFT_
**Stuck on:** _DRAFT_
**Tomorrow:** _DRAFT_
