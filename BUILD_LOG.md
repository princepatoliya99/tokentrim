# Build Log

One entry per day, matching git history. Days 1-5 below are factual.
Day 6 is a labelled draft with the plan for each day; it is converted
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
**Stuck on:** 3 of 21 model prices still todo-verify (exact cache minimums providers do not publish); live Lighthouse score not yet measured on the deployed URL.
**Tomorrow:** Day 3 check-in: confirm the exposed Groq key was rotated, convert the Day 3 log entry, keep daily commits going toward 5 distinct commit days.

---

## Day 3 — 2026-12-18

**Hours worked:** check-in only — no build hours, no commit this day
**Shipped today:** No code or docs commit on 18 Dec (git history shows the last commit on 17 Dec, `ea7771b`). Day 3 check-in only: confirmed the remaining list before the 21 Dec deadline — rotate the Groq key that was pasted in chat on 17 Dec (exposed; Vercel must hold a fresh key, model setup `openai/gpt-oss-20b` unchanged), convert BUILD_LOG days daily with real commits, and run the live Lighthouse check. The performance/accessibility fixes, fresh screenshots and voiced demo video planned for this day had already shipped on 17 Dec.
**Learned:** A plan written ahead drifts from reality within a day — the log has to record what actually happened, including a no-commit day, because it is checked against git history.
**Stuck on:** Groq key rotation unconfirmed; distinct commit days so far are 16 and 17 Dec only, so 19, 20 and 21 Dec commits are now required to reach 5.
**Tomorrow:** Verification pass (tests, required files, live health), BUILD_LOG Days 4-6 written, today's commit pushed.

---

## Day 4 — 2026-12-19

**Hours worked:** 5-6
**Shipped today:** Final verification pass: all 14 required submission files plus `.github/workflows/ci.yml` present at repo root; test suite re-run green (87/87 tests, 16 files); live site health re-checked. Tried PageSpeed Insights on the live URL — API quota exceeded (429), so no live Lighthouse score claimed yet; local mobile scores stand at Performance ~80, Accessibility 100, Best Practices 100. BUILD_LOG Day 3 converted to a factual entry (including the no-commit day) and Days 5-6 plans written below; this entry committed today for the third distinct commit day.
**Learned:** Quota-limited tooling cannot be the only evidence path — local Lighthouse plus honest labelling beats claiming a live score that was never measured.
**Stuck on:** Live Lighthouse still unmeasured (PageSpeed quota); Groq key rotation still to confirm; 3 of 21 prices todo-verify on exact cache minimums.
**Tomorrow:** Docs final pass, live Lighthouse retry (or run pagespeed.web.dev manually), Day 5 commit.

---

## Day 5 — 2026-12-20

**Hours worked:** 5-6
**Shipped today:** Live Lighthouse check completed via PageSpeed Insights (mobile): Performance 100, Accessibility 100, Best Practices 100, SEO 100 on the deployed URL, no failing audits — recorded in TESTS.md with the report link. The PageSpeed API itself was quota-limited (429) on 19 and 20 Dec, so the check was run on pagespeed.web.dev. README and submission files final read-through; this entry committed today for the fourth distinct commit day (16, 17, 19, 20 Dec).
**Learned:** Local Lighthouse on a shared CPU box understated the live score badly (~80 local vs 100 live) — measure on the real deployment before optimising further.
**Stuck on:** 3 of 21 prices todo-verify on exact cache minimums. Groq key rotated 20 Dec: fresh key pasted by PP directly into Vercel env, redeployed, live audit retested to the confirm step with the new key.
**Tomorrow:** Final checklist, Day 6 commit, submit form before 21 Dec 11:59 PM IST.

---

## Day 6 — 2026-12-21

**Hours worked:** final submission day
**Shipped today:** Final verification and consistency fix: corrected stale price-verification counts across README, ARCHITECTURE, DEVLOG and RETRO to match PRICING_SOURCES (18 of 21 verified on 2026-12-17, 3 todo-verify on exact cache minimums only). Live site, repo files and CI re-checked before sending the submission form with repo and live URLs today. This entry committed today for the fifth distinct commit day (16, 17, 19, 20, 21 Dec).
**Learned:** One source of truth matters — a verified count updated in one file but stale in four others is exactly the kind of contradiction a reviewer spots first.
**Stuck on:** 3 cache-minimum values providers do not publish exactly; kept labelled todo-verify rather than guessed.
**Tomorrow:** Wait for Round 1 result; keep prices and conversations updated.
