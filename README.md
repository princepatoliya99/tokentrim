# TokenTrim — find the cheapest model that still does the job

TokenTrim is a free LLM bill audit for engineers and founders who pay for AI APIs and suspect they are overpaying. Describe your workload in plain English (or fill a short form), review what was understood, and get an itemised "receipt" showing what you spend today, what you could spend, and exactly how much each savings lever is worth. It is built for Meterline, a fictional company, as the Credex Web Dev Intern Round 1 assignment — the audit is real and deterministic; Meterline itself is not a real business.

**Live URL:** https://tokentrim-ebon.vercel.app (opens without login; verified in an unauthenticated fetch 2026-12-17).

**Live-site intake mode (honest status, 2026-12-17):** the deployed site currently runs the **labelled demo parser** for plain-English intake — no LLM API key is set on Vercel yet, so `/api/health` reports `demoMode: true`. The cost engine, prices and report maths are identical either way; setting `LLM_API_KEY` + `AI_ENABLED=true` in Vercel and redeploying switches intake to the real LLM (see [docs/DEPLOY_GUIDE.md](docs/DEPLOY_GUIDE.md)).

## Screenshots

Captured 2026-12-16 from the running app (demo mode, sample workload).
If these images do not render, the PNG files live in `docs/screenshots/`
and may need uploading to the repo (binary files do not travel with
every push method) — filenames below are exact.

![Landing — hero with live receipt widget](docs/screenshots/landing.png)

![Audit — plain-English describe step](docs/screenshots/audit-describe.png)

![Audit — review step with inferred-field badges](docs/screenshots/audit-review.png)

![Results — itemised receipt with lever breakdown](docs/screenshots/results.png)

![Landing on mobile](docs/screenshots/landing-mobile.png)

## Demo video

[Watch the demo walkthrough](docs/demo.webm) — screen recording
(landing → describe → review → results receipt) captured 2026-12-16
from the running app in demo mode. If the video file is missing from
the repo, upload `docs/demo.webm` alongside the screenshots; the
60–90 second narration script is in
[docs/SUBMISSION_CHECKLIST.md](docs/SUBMISSION_CHECKLIST.md).

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000  (design system preview at /design)
```

That is enough. **Demo mode needs zero environment variables**: with no keys set, the app still runs end to end (see below). To use real services, copy `.env.example` to `.env.local` and fill in what you have — every variable is optional and documented there.

Verify everything:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

## Demo mode (zero env) vs real services

A reviewer can run this with no accounts and no keys. Production only gets _more_ real as keys are added — never different in its maths.

| Piece                         | No keys (demo mode)                                                           | Keys present                                     |
| ----------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------ |
| Report / lead / event storage | In-memory store (per server instance, lost on redeploy)                       | Supabase (Postgres + RLS)                        |
| Plain-English intake          | Labelled heuristic demo parser (regex-based, **not** an LLM — the UI says so) | Real LLM extraction (OpenAI-compatible endpoint) |
| Lead email                    | Accepted and logged server-side; no email sent                                | Sent via Resend                                  |
| Rate limiting / spend cap     | In-memory counters                                                            | Upstash Redis                                    |
| Cost engine, prices, tiers    | Identical — pure deterministic code, no I/O                                   | Identical                                        |

Honest limitation: in demo mode on serverless hosting, a shared report link lives in one instance's memory, so it can stop working after a redeploy or on a different instance. Add Supabase keys for durable share links. See [ARCHITECTURE.md](ARCHITECTURE.md).

## Environment variables

All optional. Server-only keys must never use the `NEXT_PUBLIC_` prefix and must never be committed (`.env.local` is gitignored). Full click-by-click setup: [docs/DEPLOY_GUIDE.md](docs/DEPLOY_GUIDE.md).

| Variable                            | Needed for                                              | If missing                                     |
| ----------------------------------- | ------------------------------------------------------- | ---------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`              | Correct share links + OG metadata                       | Falls back to request origin                   |
| `SUPABASE_URL`                      | Durable reports/leads                                   | In-memory demo store                           |
| `SUPABASE_ANON_KEY`                 | Reserved (server does not use it)                       | Nothing breaks                                 |
| `SUPABASE_SERVICE_ROLE_KEY`         | Server writes to Supabase (bypasses RLS — server-only!) | In-memory demo store                           |
| `RESEND_API_KEY`                    | Sending the report email                                | Lead accepted + logged, no email               |
| `EMAIL_FROM`                        | Verified sender for that email                          | No email sent                                  |
| `UPSTASH_REDIS_REST_URL`            | Shared rate limits + LLM spend ledger                   | In-memory counters                             |
| `UPSTASH_REDIS_REST_TOKEN`          | Same as above                                           | In-memory counters                             |
| `LLM_API_KEY`                       | Real plain-English intake                               | Labelled demo parser                           |
| `LLM_PROVIDER`                      | Provider label for intake                               | Default behaviour                              |
| `LLM_MODEL`                         | Cheap extraction model name                             | Placeholder default — set it for your provider |
| `LLM_BASE_URL`                      | OpenAI-compatible endpoint                              | `https://api.openai.com/v1`                    |
| `AI_ENABLED`                        | Set `false` to disable intake cleanly                   | Intake on (demo or real)                       |
| `LLM_DAILY_BUDGET_USD`              | Global daily LLM spend cap (default $2, max $5)         | $2                                             |
| `METERLINE_BOOKING_URL`             | Book-a-call link for high-savings reports               | Placeholder CTA                                |
| `NEXT_PUBLIC_METERLINE_BOOKING_URL` | Public copy of the booking link                         | Placeholder CTA                                |

## How the savings are calculated (short version)

Per workload line: **baseline → downgrade OR routing** (mutually exclusive; both are priced, the bigger saving wins) **→ prompt caching** on the resulting model, counted only on the real-time share of traffic **→ batch discount** on the batchable share (a disjoint partition, so caching and batch never double-count the same request) **→ committed capacity** at 20% off what remains. Cache maths assumes 5% of cached-prefix tokens are writes and 95% are reads. The LLM, when used, only extracts workload lines for human review — it never sees prices and never does cost maths. Prices and quality tiers for 21 models live in [PRICING_SOURCES.md](PRICING_SOURCES.md) and [MODEL_TIERS.md](MODEL_TIERS.md) (11 verified against official pages, 10 marked todo-verify where only secondary terms were confirmed).

The call to action depends on total monthly saving: **over $1,000/mo** → book a Meterline call; **$50–$1,000/mo** → email-me-the-report; **under $50/mo** → an honest "you're already efficient" state with a price-drop notify signup.

## Decisions (five trade-offs)

1. **Deterministic engine, LLM only for extraction.** All money maths is pure TypeScript with tests; the LLM turns English into draft lines that a human reviews. Trade-off: less "magic", but every number is reproducible and defensible — the right call for a tool whose whole value is trust.
2. **Downgrade XOR routing, not both stacked.** The first spec stacked downgrade, then routing, then caching/batch. That risks double-counting and is hard to explain on a receipt. Pricing both and taking the larger saving is simpler to defend; marginal lever savings still sum exactly to the total.
3. **Conservative cache/batch partition.** Caching is counted only on real-time traffic and batch only on the batchable share, even though some providers document stacking. Trade-off: we may understate savings for those providers, but we never overstate — the safer error for an audit.
4. **Demo mode with zero env vars.** In-memory storage, a clearly labelled heuristic intake parser, and lead accept-and-log mean the app runs anywhere with no setup. Trade-off: demo share links are not durable on serverless, and demo parsing is weaker than a real LLM — both labelled honestly in the UI and docs.
5. **Receipt design identity over generic SaaS look.** Paper/ink/lime/vermilion, Fraunces + Inter Tight + JetBrains Mono, dotted leaders and strikethrough old prices. Trade-off: more custom CSS than a stock theme, and lime/vermilion need strict contrast rules (lime is a fill, never small text on paper) — but the report reads like the audited invoice it is.

More decisions and deviations: [docs/DECISIONS.md](docs/DECISIONS.md).

## Deploy

Short version: create a **public** GitHub repo, push, import it in Vercel, deploy with **zero env vars** (demo mode works), check it in an incognito window, then add real keys if you have them and redeploy.

- Beginner click-by-click guide: [docs/DEPLOY_GUIDE.md](docs/DEPLOY_GUIDE.md)
- Submission checklist (17–18 Dec): [docs/SUBMISSION_CHECKLIST.md](docs/SUBMISSION_CHECKLIST.md)
- How to split the work into logical commits: [docs/COMMIT_PLAN.md](docs/COMMIT_PLAN.md)

## Required submission files (repo root)

| File                                                   | What it is                                                   |
| ------------------------------------------------------ | ------------------------------------------------------------ |
| [README.md](README.md)                                 | This file                                                    |
| [ARCHITECTURE.md](ARCHITECTURE.md)                     | System design, data flow, lever maths, scaling               |
| [DEVLOG.md](DEVLOG.md)                                 | Honest development notes                                     |
| [BUILD_LOG.md](BUILD_LOG.md)                           | Day-by-day build log                                         |
| [RETRO.md](RETRO.md)                                   | Retrospective (draft — PP to review in own words)            |
| [TESTS.md](TESTS.md)                                   | Test inventory and how to run                                |
| [PRICING_SOURCES.md](PRICING_SOURCES.md)               | 21 models, prices, sources, verification status              |
| [MODEL_TIERS.md](MODEL_TIERS.md)                       | Quality tiers T1–T4 per task type                            |
| [PROMPTS.md](PROMPTS.md)                               | The actual intake prompt, schema, failure modes              |
| [GTM.md](GTM.md)                                       | Go-to-market plan (first 100 users, zero budget)             |
| [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md)                 | CAC, conversion maths, $1M ARR conditions                    |
| [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) | Interview script + templates (none completed yet — see file) |
| [LANDING_COPY.md](LANDING_COPY.md)                     | Hero, CTA, mocked proof, FAQ                                 |
| [METRICS.md](METRICS.md)                               | North Star metric and instrumentation                        |

Extra docs in `docs/`: [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md), [DECISIONS.md](docs/DECISIONS.md), [DEPLOY_GUIDE.md](docs/DEPLOY_GUIDE.md), [COMMIT_PLAN.md](docs/COMMIT_PLAN.md), [SUBMISSION_CHECKLIST.md](docs/SUBMISSION_CHECKLIST.md).
