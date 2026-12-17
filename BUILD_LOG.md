# Build Log

One entry per day, matching git history. Day 1 and Day 2 below are factual.
Days 3-6 are labelled drafts with the plan for each day; each one is converted
to a factual entry on the day it happens, with the real hours for that day.

## Day 1 — 2026-12-16

**Hours worked:** 5-6
**Shipped today:** Planning docs first (PRD, SRS, project plan, 15 Mermaid diagrams), then Phase 0 foundation (Next.js 16 + TypeScript strict, Tailwind v4 receipt design system, base components, theme toggle, `/design` preview, CI, submission-file templates; lint/typecheck/test/build green). PP then clarified submission is 17–18 Dec (not urgent; superseding the 21 Dec plan), and overrode the phase-by-phase stop-points in favour of one whole-app AI-assisted build, reviewed and committed in logical chunks across 16–18 Dec: model registry + pricing sources (21 models), deterministic cost engine (downgrade XOR routing → caching → batch → committed 20%), manual + plain-English intake with labelled demo parser and real LLM path, results receipt with waterfall/what-if, share links + OG images, lead capture with saving-band CTAs, Supabase schema + RLS, rate limiting + $2/day LLM spend cap, tests, and the submission docs. Demo mode runs with zero env vars.
**Learned:** Spec-first paid off — the lever double-count risk and the LLM spend cap were caught on paper, not in production. Lint rules (setState-in-effect, `<a>` vs `Link`) and computed colour-contrast ratios caught real problems early. A zero-env demo mode makes the whole app reviewable without accounts, at the cost of non-durable share links.
**Stuck on:** 10 of 21 model prices still todo-verify; no customer conversations completed yet; deploy + screenshots + demo video still to do before submitting 17–18 Dec.
**Tomorrow:** Review and commit intake/results/backend chunks (see `docs/COMMIT_PLAN.md`), deploy, start customer conversations. Draft entries below map to those chunks — keep only what actually happens, with real hours.

---

## Day 2 — 2026-12-17

**Hours worked:** 5-6
**Shipped today:** TokenTrim went live on Vercel (production, from GitHub `main` commit `4ef06b0`): https://tokentrim-ebon.vercel.app, verified reachable without login (incognito-safe). The live site runs in zero-env demo mode — labelled demo parser for plain-English intake, no LLM key set yet; the deterministic cost engine is identical. Then a fix pass: landing receipt widget now renders the real computed figures on first paint (no $0.00 flash; count-up only when the user changes slider/model), Open Graph + Twitter card tags added to the landing page (report pages already had them, with the savings figure in the OG image), "Design" link removed from the public nav/footer/command palette (`/design` page kept), `POST /api/report` rate-limited to 20/hour/IP with tests, `vitest.config.ts` renamed to `vitest.config.mts`, Turbopack root pinned in `next.config.ts`, README live URL filled in, DEVLOG aligned with this log. Lint, typecheck, tests and production build re-run after the fixes. Held 3 customer conversations (Nikhil, Krish, Monish — freshers building projects, approx $20-50/month LLM spend each, about 10 minutes each on call) and wrote them up in CUSTOMER_CONVERSATIONS.md. RETRO finalised with self-ratings 8-9. Enabled real LLM intake on Vercel (Groq key in env, model openai/gpt-oss-20b after two 404 model names and an empty-response fix for reasoning models) and verified the live audit reaches the confirm step.
**Learned:** A count-up that starts at 0 makes the first paint lie ($0.00) even when the engine is right — render the real number first, animate only on change. Deployment protection settings are worth checking explicitly: preview URLs can sit behind login while the production domain is public.
**Stuck on:** Real LLM intake not yet enabled on the live site (needs `LLM_API_KEY` in Vercel + redeploy); 3 of 21 model prices still todo-verify (exact cache minimums providers do not publish).
**Tomorrow:** Push performance/accessibility fixes, new screenshots and the demo video with voice; redeploy and re-check Lighthouse on the live URL.

---

## DRAFT — following days (plan, convert each day)

### DRAFT Day 3 — 2026-12-18

**Hours worked:** _approx 5-6, confirm on the day_
**Shipped today:** _DRAFT — performance and accessibility fixes (Accessibility 93 to 100 locally, landing transfer size cut), fresh screenshots, demo video with voice narration, redeploy to Vercel, Lighthouse re-check on the live URL._
**Learned:** _DRAFT_
**Stuck on:** _DRAFT_
**Tomorrow:** _DRAFT — customer conversations and enabling the real LLM on Vercel._

### DRAFT Day 4 — 2026-12-19

**Hours worked:** _approx 5-6, confirm on the day_
**Shipped today:** _DRAFT — customer conversations written up from real notes, LLM API key set in Vercel with AI_ENABLED=true, live intake tested end to end._
**Learned:** _DRAFT_
**Stuck on:** _DRAFT_
**Tomorrow:** _DRAFT — RETRO and docs final pass._

### DRAFT Day 5 — 2026-12-20

**Hours worked:** _approx 5-6, confirm on the day_
**Shipped today:** _DRAFT — RETRO rewritten in my own words, README and submission files final check, CI green confirmed._
**Learned:** _DRAFT_
**Stuck on:** _DRAFT_
**Tomorrow:** _DRAFT — final checklist and submit._

### DRAFT Day 6 — 2026-12-21

**Hours worked:** _approx 5-6, confirm on the day_
**Shipped today:** _DRAFT — final verification: repo public, live URL opens in incognito, every required file at repo root, submission form sent._
**Learned:** _DRAFT_
**Stuck on:** _DRAFT_
**Tomorrow:** _DRAFT — wait for Round 1 result; keep prices and conversations updated._
