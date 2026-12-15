# Submission checklist — TokenTrim (submit 17–18 Dec 2026)

Slow and perfect beats fast. Work top to bottom over 1–2 days. Tick each box only when it is actually done.

## A. Local verification (your machine)

- [ ] Unzip the project. Open terminal **inside** the `tokentrim` folder.
- [ ] `ls` shows `package.json` — if not, you are in the wrong folder; `cd` until it does.
- [ ] `npm install`
- [ ] `npm run lint` — clean
- [ ] `npm run typecheck` — clean
- [ ] `npm test` — all green; copy the exact summary (files + tests) into `TESTS.md`, replacing placeholders
- [ ] `npm run build` — succeeds with no `.env.local` (demo mode proof)
- [ ] `npm run dev`, then click through at http://localhost:3000:
  - [ ] Landing loads; live receipt widget numbers change with inputs
  - [ ] `/audit` describe: type a support-bot description → review screen shows inferred badges → edit a value → confirm
  - [ ] `/audit` manual: fill the form → report generates
  - [ ] Results: waterfall, per-line cards, assumptions, what-if sliders move the totals
  - [ ] CTA bands: check a >$1,000/mo saving, a $50–$1,000 one, and a <$50 one if you can construct them
  - [ ] Share link opens the public report; lead/email form submits without error
  - [ ] Dark mode toggle; mobile width (resize browser or phone); keyboard-only pass on the audit flow
  - [ ] `/design` preview renders in both themes

## B. Honesty pass on docs (before committing them)

- [ ] `BUILD_LOG.md`: real hours filled in; Day 1 entry matches reality; draft days edited/deleted to match actual days worked
- [ ] `RETRO.md`: rewritten in your own words; self-ratings are yours
- [ ] `DEVLOG.md`: corrected to your memory; your own notes added
- [ ] `CUSTOMER_CONVERSATIONS.md`: status is truthful — real conversations only, exact quotes, or the honest "none yet" note stays
- [ ] `PRICING_SOURCES.md`: todo-verify labels still accurate (verify more if time allows — quality over speed)
- [ ] `TESTS.md`: final counts + Lighthouse scores pasted with date
- [ ] `README.md`: live URL, screenshots, demo video link replace all PLACEHOLDERs

## C. GitHub + commits (PP commits; Muse never does)

- [ ] Create **public** GitHub repo `tokentrim` (no auto-README). Full steps: [DEPLOY_GUIDE.md](DEPLOY_GUIDE.md).
- [ ] Commit in logical chunks across the days you actually review them: [COMMIT_PLAN.md](COMMIT_PLAN.md) (16 Dec foundation/data/engine → 17 Dec intake/results/backend → 18 Dec docs/polish). Never backdate.
- [ ] Before each commit: `git status` — no `.env.local`, no keys, no `node_modules`.
- [ ] Push; open the repo in an incognito window; README renders; all 14 root files visible.

## D. Deploy (Vercel)

- [ ] Import repo in Vercel → Deploy with **zero env vars** first (demo mode). Steps: [DEPLOY_GUIDE.md](DEPLOY_GUIDE.md).
- [ ] Incognito check of the live URL: `/`, `/audit`, describe + manual flows, results, share link, dark mode, mobile.
- [ ] Optional but recommended: add Supabase (durable share links), then Resend / Upstash / LLM key one at a time, redeploying and re-testing after each.
- [ ] Set `NEXT_PUBLIC_SITE_URL` to the live URL, redeploy, verify share/OG preview.
- [ ] Paste live URL into `README.md`, commit, push, confirm redeploy.

## E. Screenshots (add to README)

- [ ] Landing (hero + live widget)
- [ ] Audit — describe step
- [ ] Audit — review step (inferred badges visible)
- [ ] Manual form
- [ ] Results receipt (waterfall + savings)
- [ ] Shared report / OG preview
- [ ] Mobile view (results or landing)

## F. Demo video (60–90 seconds)

Record screen + voice. Script:

1. **(0–10s, landing)** "This is TokenTrim — a free audit for your LLM bill. It finds the cheapest model that still does the job."
2. **(10–30s, describe)** Type/paste a workload: "I'll describe a support bot in plain English." Submit. "It extracts draft lines — notice the inferred badges on anything it guessed. Nothing is priced until I review it."
3. **(30–55s, review → results)** Confirm → receipt. "Here's the itemised receipt: what we spend, what we could spend, and each lever — downgrade or routing, caching, batch, committed capacity — with no double counting."
4. **(55–75s, what-if + share)** Move a slider. "What-if re-runs the same deterministic engine." Copy share link, open it. "Shareable report with an OG preview."
5. **(75–90s, close)** Show CTA band. "Over a thousand a month saving earns a call; under fifty, it honestly says you're already efficient. Prices are sourced and dated in the repo."

- [ ] Video recorded, link added to `README.md`

## G. Submission form

- [ ] Public GitHub repo URL (opens in incognito, no login wall)
- [ ] Deployed live URL (opens in incognito, demo or real mode working)
- [ ] Demo video link (if the form asks)
- [ ] All **14 required files at repo root**: `README.md`, `ARCHITECTURE.md`, `DEVLOG.md`, `BUILD_LOG.md`, `RETRO.md`, `TESTS.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md`, `LANDING_COPY.md`, `METRICS.md`
- [ ] Any form-specific fields answered truthfully (hours, conversations, AI-tool use)

## H. Final honesty checks (last look before Submit)

- [ ] No PLACEHOLDER left anywhere it claims a fact (search the repo for `PLACEHOLDER`)
- [ ] BUILD_LOG hours and dates match commit history
- [ ] Customer conversations: real people, real quotes — or honest status
- [ ] No secret in repo, screenshots, or video (search for `sk-`, `service_role`, `.env`)
- [ ] Live URL in README = URL in the form = URL you just tested in incognito
- [ ] You can explain, without notes: lever order, no-double-count partition, demo vs real mode, $2/day cap behaviour
