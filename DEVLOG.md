# Devlog — TokenTrim

Honest development notes for this build. This project was built with heavy AI assistance (Muse) under my direction: I set the product decisions, constraints, and deadlines; the AI wrote most of the code and drafts of these docs; I review, run, and own the result. Entries below describe what actually happened in the build session(s), not an idealised version.


## 2026-12-16 — Planning first, then the whole app

The day started with documents, not code: a PRD, an SRS, a project plan, and a diagrams file (context, use-case, DFD, activity, sequence, ER, architecture — 15 Mermaid diagrams). Writing the spec first forced the hard decisions early: the LLM only extracts, the engine is deterministic, savings levers must never double-count, and the intake LLM spend needed a hard daily cap.

The original plan was a six-day build (16–21 Dec), phase by phase, stopping after each phase for review. Phase 0 shipped first: Next.js 16 + TypeScript strict + Tailwind v4, the receipt design system (paper/ink/lime/vermilion tokens, Fraunces + Inter Tight + JetBrains Mono), base components, theme toggle, a `/design` preview page, CI, and templates for the required submission files. Lint, typecheck, tests, and build were green at that point.

Then the plan changed twice in one day: first a submit-today scare, then PP's clarification — not urgent, submit in 1–2 days (17–18 Dec), slow and perfect, superseding the original 21 Dec six-day plan. I overrode the phase-by-phase stop-points and asked for the whole app in one build, keeping the phase order as commit chunks to review and commit across 16–18 Dec. That trade-off is recorded in `docs/DECISIONS.md`. The build itself covered: model registry and pricing sources, the cost engine with its lever waterfall, manual + plain-English intake (real LLM path plus a labelled demo parser), results receipt with waterfall and what-if, share links with OG images, lead capture with saving-band CTAs, Supabase schema with RLS, rate limiting and the spend ledger, and these docs.

## 2026-12-17 — Live on Vercel, then a fix pass

TokenTrim deployed to Vercel production from GitHub `main` (`4ef06b0`): https://tokentrim-ebon.vercel.app. It opens without login (production domain is public; only preview URLs sit behind Vercel login). It first went live in zero-env demo mode (labelled demo parser); later the same day real LLM intake was enabled on Vercel via Groq `openai/gpt-oss-20b` and verified live reaching the confirm step — `/api/health` now reports `intakeMode: "llm"`.

Same-day fixes, matching `BUILD_LOG.md` Day 2: the landing receipt widget rendered $0.00 on first paint before counting up — it now server-renders the real computed figures and only animates when the user changes the slider or model. Landing page gained Open Graph + Twitter card tags (report pages already had them, savings figure in the OG image). The "Design" link came out of the public nav, footer and command palette; the `/design` page itself stays. `POST /api/report` got the missing rate limit (20/hour/IP, 429 with `retryAfterSeconds`, tested). `vitest.config.ts` became `vitest.config.mts`, Turbopack's root is pinned in `next.config.ts`, and the README now carries the real live URL plus the honest intake-mode status.

Closed the same day: prices verified down to 3 todo-verify (exact cache minimums), 3 customer conversations held and written up, real LLM intake enabled and verified live. Still open: live Lighthouse score on the deployed URL.

## Decisions that mattered

- **Downgrade XOR routing.** The first spec stacked downgrade → routing → caching/batch. On paper that can double-count and is hard to explain. Pricing both and taking the bigger saving is simpler and the lever savings still sum exactly.
- **Cache/batch partition.** Caching counted only on real-time traffic, batch only on the batchable share. Conservative on purpose: understate rather than overstate.
- **Demo mode with zero env vars.** In-memory store, heuristic demo intake parser (labelled in the UI), lead accept-and-log. A reviewer with no keys still gets the full flow; real services switch on when keys exist. The honest cost: demo share links are not durable on serverless.
- **Tighter intake limits than the SRS.** 1,500 chars, 8s timeout, 1 retry, $2/day global cap, 5/hr + 15/day per IP. Cheap insurance against a runaway bill on a free tool.

## Friction and fixes (real ones)

- Lint caught real issues in Phase 0: a `setState`-in-effect pattern and a plain `<a>` where Next `Link` belonged. Both fixed rather than suppressed — the lint rules were right.
- Colour contrast needed computed checks, not vibes: lime on paper is 1.16:1 (never as text), vermilion on paper is 3.56:1 (large/bold or labelled only). The design system doc now carries the ratio table and the rules.
- The cache/batch double-count risk was a design bug caught on paper before it became a code bug: if caching and batch both apply to the same request, savings inflate. The disjoint partition is the fix, and engine tests pin it down.

## What I do not trust yet

- 3 of 21 models are marked todo-verify in `PRICING_SOURCES.md` on exact minimum cache tokens only (providers publish a range, not an exact value). Base prices for all 21 were checked against official pages on 2026-12-17.
- The intake prompt has only been exercised with test inputs I wrote (including a support-bot example), not real user text. Inferred-field defaults are guesses until real users correct them.
- No customer conversations are completed yet — see `CUSTOMER_CONVERSATIONS.md` for the honest status and the outreach plan.
- Lighthouse still needs a run on the deployed build before submitting.

## Next (if time after submission)

Resolve the 3 remaining todo-verify cache minimums when providers publish exact values, add a strict CSP, and put durable storage (Supabase) behind the deployed demo so share links survive redeploys.

Hours: approx 5-6 per day. I ran the app locally on my Mac, pushed to GitHub myself, and verified the live site opens in an incognito window.

## 2026-12-18 — Check-in only

No commit this day. Remaining list confirmed before the 21 Dec deadline: rotate the exposed Groq key, daily BUILD_LOG conversion with real commits, live Lighthouse check.

## 2026-12-19 — Verification pass

All 14 required submission files plus CI present; tests re-run 87/87 green; PageSpeed Insights on the live URL hit API quota (429), so no live Lighthouse score is claimed — local mobile scores stand (Performance ~80, Accessibility 100, Best Practices 100). BUILD_LOG Days 3-4 converted to factual entries, Days 5-6 planned.
