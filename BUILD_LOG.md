# Build Log

One entry per day. Honest entries only — never backdate, never present a
plan as something that already happened. PP is submitting in 1–2 days
(17–18 Dec), so this log will not fabricate six days: Day 1 below is
factual, Day 2 below is factual; the remaining entry is a labelled draft PP must
convert to what he actually does that day (or delete), with real hours.

## Day 1 — 2026-12-16

**Hours worked:** _PLACEHOLDER — PP: fill in your real hours for today before submitting._
**Shipped today:** Planning docs first (PRD, SRS, project plan, 15 Mermaid diagrams), then Phase 0 foundation (Next.js 16 + TypeScript strict, Tailwind v4 receipt design system, base components, theme toggle, `/design` preview, CI, submission-file templates; lint/typecheck/test/build green). PP then clarified submission is 17–18 Dec (not urgent; superseding the 21 Dec plan), and overrode the phase-by-phase stop-points in favour of one whole-app AI-assisted build, reviewed and committed in logical chunks across 16–18 Dec: model registry + pricing sources (21 models), deterministic cost engine (downgrade XOR routing → caching → batch → committed 20%), manual + plain-English intake with labelled demo parser and real LLM path, results receipt with waterfall/what-if, share links + OG images, lead capture with saving-band CTAs, Supabase schema + RLS, rate limiting + $2/day LLM spend cap, tests, and the submission docs. Demo mode runs with zero env vars.
**Learned:** Spec-first paid off — the lever double-count risk and the LLM spend cap were caught on paper, not in production. Lint rules (setState-in-effect, `<a>` vs `Link`) and computed colour-contrast ratios caught real problems early. A zero-env demo mode makes the whole app reviewable without accounts, at the cost of non-durable share links.
**Stuck on:** 10 of 21 model prices still todo-verify; no customer conversations completed yet; deploy + screenshots + demo video still to do before submitting 17–18 Dec. _PLACEHOLDER — PP: add anything else you personally got stuck on._
**Tomorrow:** Review and commit intake/results/backend chunks (see `docs/COMMIT_PLAN.md`), deploy, start customer conversations. Draft entries below map to those chunks — keep only what actually happens, with real hours.

---

## Day 2 — 2026-12-17

**Hours worked:** _PLACEHOLDER — PP: fill in your real hours for today before submitting._
**Shipped today:** TokenTrim went live on Vercel (production, from GitHub `main` commit `4ef06b0`): https://tokentrim-ebon.vercel.app, verified reachable without login (incognito-safe). The live site runs in zero-env demo mode — labelled demo parser for plain-English intake, no LLM key set yet; the deterministic cost engine is identical. Then a fix pass: landing receipt widget now renders the real computed figures on first paint (no $0.00 flash; count-up only when the user changes slider/model), Open Graph + Twitter card tags added to the landing page (report pages already had them, with the savings figure in the OG image), "Design" link removed from the public nav/footer/command palette (`/design` page kept), `POST /api/report` rate-limited to 20/hour/IP with tests, `vitest.config.ts` renamed to `vitest.config.mts`, Turbopack root pinned in `next.config.ts`, README live URL filled in, DEVLOG aligned with this log. Lint, typecheck, tests and production build re-run after the fixes.
**Learned:** A count-up that starts at 0 makes the first paint lie ($0.00) even when the engine is right — render the real number first, animate only on change. Deployment protection settings are worth checking explicitly: preview URLs can sit behind login while the production domain is public.
**Stuck on:** Real LLM intake not yet enabled on the live site (needs `LLM_API_KEY` in Vercel + redeploy); 10 of 21 model prices still todo-verify; no customer conversations completed yet. _PLACEHOLDER — PP: add anything else you personally got stuck on._
**Tomorrow:** _PLACEHOLDER — PP: write what you actually plan/do next (e.g. enable real LLM on Vercel, price verification, customer conversations, RETRO in your own words)._

---

## DRAFT — following days (not completed work yet)

Submission is planned for 17–18 Dec 2026. The entries below are **labelled drafts mapped to the commit chunks in `docs/COMMIT_PLAN.md`**, to be edited into honest entries **only for work actually done that day**, with real hours and real dates. Delete any day that does not happen; never backdate.

### DRAFT Day 3 — 2026-12-18 (docs, screenshots, video, submit)

**Hours worked:** _DRAFT_
**Shipped today:** _DRAFT — e.g. final doc pass in own words, screenshots + demo video, final test/Lighthouse run, submission form. Edit to reality._
**Learned:** _DRAFT_
**Stuck on:** _DRAFT_
**Tomorrow:** _DRAFT_
