# TokenTrim — Architecture

TokenTrim is a free LLM bill audit by Meterline (a fictional company, Credex Round 1). One rule shapes everything: **the LLM never does money maths.** A language model (or, in demo mode, a labelled heuristic parser) only turns plain English into draft workload lines. A human reviews those lines. A pure, deterministic TypeScript engine prices them. Same inputs, same report, every time.

## System diagram

```mermaid
flowchart LR
    U[Visitor] --> L[Landing page<br/>live receipt widget<br/>real engine]
    L --> A[Audit: describe<br/>plain English ≤1,500 chars]
    L --> M[Audit: manual form]
    A --> I[POST /api/intake<br/>rate limit + spend cap]
    I -->|LLM_API_KEY set| LLM[LLM extraction<br/>8s timeout, 1 retry<br/>never sees prices]
    I -->|no key| DEMO[Demo heuristic parser<br/>labelled in UI]
    LLM --> V[Server-side validation<br/>Zod schema, model mapping]
    DEMO --> V
    V --> R[Review screen<br/>inferred badges,<br/>user corrects]
    M --> R
    R --> E[Cost engine<br/>pure, deterministic]
    E --> REP[POST /api/report<br/>compute + persist]
    REP --> S[(Supabase<br/>or in-memory demo store)]
    REP --> RES[Results receipt<br/>waterfall, what-if]
    RES --> SH[Share link /r/id<br/>+ OG image]
    SH --> S
    RES --> LEAD[POST /api/lead]
    LEAD --> S
    LEAD -->|keys set| MAIL[Resend email]
    LEAD -->|no keys| LOG[Accept + log]
```

```mermaid
flowchart TD
    B[0. Baseline<br/>current model] --> D{1. Downgrade OR routing<br/>price both, bigger saving wins}
    D -->|downgrade| D1[Cheapest model meeting<br/>quality tier for task]
    D -->|routing| D2[Easy share to small model,<br/>rest stays]
    D1 --> C[2. Caching on resulting model<br/>5% writes / 95% reads<br/>real-time share only]
    D2 --> C
    C --> BA[3. Batch discount<br/>batchable share only<br/>disjoint from caching]
    BA --> CO[4. Committed capacity<br/>20% off what remains]
    CO --> T[Optimised monthly cost<br/>lever savings sum exactly]
```

## Data flow: describe → review → report → share → lead

1. **Describe.** The visitor either writes plain English (max 1,500 characters) on `/audit`, or fills the manual form. The landing page's live receipt widget already runs the real engine on sample inputs, so the first numbers a visitor sees come from the same code as the final report — no demo-only maths that could disagree later.
2. **Intake.** `POST /api/intake` checks per-IP rate limits (5/hour, 15/day) and the global daily LLM spend cap before doing any work. With an `LLM_API_KEY`, it calls an OpenAI-compatible chat endpoint with the extraction prompt in [PROMPTS.md](PROMPTS.md). Without a key, a transparent regex/heuristic parser extracts what it can and flags the result `demo: true`; the UI labels it as demo parsing. Either way, output is validated server-side against a strict Zod schema, model names are mapped to catalogue IDs (unknown names stay unmapped with a warning rather than being guessed), and every field the user did not state is listed in `inferredFields`.
3. **Review.** Nothing is priced until the user sees the draft lines with "inferred" badges on guessed fields and can edit or confirm them. This human checkpoint is the main defence against a confident-but-wrong extraction producing a confident-but-wrong bill.
4. **Report.** `POST /api/report` runs the engine over the reviewed lines and persists the lines + result (Supabase, or the in-memory demo store). The results page shows the receipt: current spend, optimised spend, a lever waterfall, per-line cards, assumptions, and what-if sliders that re-run the same engine client-side.
5. **Share.** Each report gets a public `/r/[id]` page and a dynamic OG image (`/api/og/[id]`, via `next/og`). Public reports contain workload lines and engine results only — never lead email or other PII. Reports and leads are separate tables/maps, and the public read path only ever touches the reports side.
6. **Lead.** The CTA depends on total monthly saving: over $1,000/mo shows the Meterline book-a-call card; $50–$1,000/mo offers email-the-report; under $50/mo shows an honest "already efficient" state with a price-drop notify signup. `POST /api/lead` stores the lead (qualification is computed server-side from the saving, never trusted from the client) and sends email via Resend when keys exist; in demo mode it accepts and logs.

## Stack and why

| Layer                        | Choice                                                              | Why                                                                                                                                                                                                     |
| ---------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework                    | Next.js 16 (App Router), React 19, TypeScript strict                | One deployable unit: pages, API routes, OG images. Strict TS catches shape errors between intake, engine, and UI at compile time.                                                                       |
| Styling                      | Tailwind CSS v4 (tokens in CSS `@theme`) + Radix primitives         | The receipt design system (paper/ink/lime/vermilion, Fraunces/Inter Tight/JetBrains Mono) needs custom tokens; Radix gives accessible dialog/slider/tooltip behaviour without hand-rolling focus traps. |
| Validation                   | Zod everywhere (env, intake output, API bodies, lead form)          | Untrusted input — especially LLM output — is never used before it parses against a schema.                                                                                                              |
| Storage                      | Supabase Postgres, or in-memory demo store behind the same contract | Durable reports/leads with RLS in production; zero-setup demo mode for reviewers. One interface, two backends.                                                                                          |
| Email                        | Resend                                                              | Simple transactional API; absent keys degrade to accept-and-log instead of erroring.                                                                                                                    |
| Rate limiting / spend ledger | Upstash Redis, or in-memory counters                                | Shared counters across serverless instances when configured; still protected (per-instance) when not.                                                                                                   |
| Charts / motion              | Recharts (lazy-loaded), Motion                                      | Waterfall chart and number tweens without bloating the landing bundle; `prefers-reduced-motion` respected.                                                                                              |
| Tests                        | Vitest + Testing Library; Playwright available for e2e              | Engine and validation are pure functions — fast, exact unit tests. See [TESTS.md](TESTS.md).                                                                                                            |
| Hosting                      | Vercel                                                              | Native Next.js support; deploys with zero env vars in demo mode.                                                                                                                                        |

## The cost engine and the no-double-count rule

The engine (`src/lib/engine/`) is pure: no I/O, no env, no randomness, no clock. Per workload line:

0. **Baseline** — current model at list prices from the registry (21 models; [PRICING_SOURCES.md](PRICING_SOURCES.md), tiers in [MODEL_TIERS.md](MODEL_TIERS.md)).
1. **Downgrade XOR routing** — downgrade prices the cheapest model whose tier for this task type meets the user's quality requirement; routing sends an assumed "easy share" of requests (per task type, adjustable in what-if) to a small model and keeps the rest. Both are priced; the larger saving wins; the loser is traced as not applied. Neither may increase cost.
2. **Caching** — on the _resulting_ segment(s) from step 1, using that model's real cache write/read prices. Assumes 5% of cached-prefix tokens are writes, 95% reads, and only counts where the repeated prefix clears the model's minimum cacheable size.
3. **Batch** — the provider's batch discount on the batchable share.
4. **Committed capacity** — flat 20% off what remains. The report also shows the self-serve cost before this lever, so the free audit never depends on buying anything.

**No double counting:** traffic is partitioned into a real-time share (`1 − batchable%`) and a batchable share (`batchable%`). Caching savings are counted only on the real-time share; the batch discount only on the batchable share of the pre-cache cost. The two levers act on disjoint requests and never stack on the same one — deliberately conservative, since only some providers document cache+batch stacking. Every lever's saving is the marginal difference between consecutive stages, so applied savings telescope and sum exactly to `currentMonthly − optimisedMonthly`.

## LLM cost and latency bounds

- Input capped at 1,500 characters; output capped at 900 tokens; temperature 0.1; JSON-object response format where supported.
- 8-second timeout per attempt, 1 retry (on validation failure, or a plain retry if the provider rejects JSON mode).
- Per-IP limits: 5 intake calls/hour, 15/day.
- Global daily spend cap: **$2/day by default** (configurable up to $5). Cost is reserved before the call using a conservative estimate (assumed $1/1M input, $4/1M output for a cheap extraction model) and settled against provider-reported usage when available.
- **Cap-hit behaviour:** when the daily cap or a rate limit is hit, intake refuses cleanly with a clear error and the manual form remains fully available. The audit never dead-ends because the LLM budget ran out, and the spend can never run away — worst case is the cap, by construction.
- `AI_ENABLED=false` disables intake entirely (manual form only) — a kill switch that needs no deploy of new code.

## Demo mode vs real mode

| Piece                   | Demo (zero env)                                     | Real (keys present)                  |
| ----------------------- | --------------------------------------------------- | ------------------------------------ |
| Storage                 | In-memory Maps on `globalThis`                      | Supabase Postgres                    |
| Intake                  | Heuristic demo parser, `demo: true`, labelled in UI | LLM extraction, same output contract |
| Lead email              | Accept + log server-side                            | Resend sends report link             |
| Rate limit / spend cap  | In-memory counters (per instance)                   | Upstash Redis (shared)               |
| Engine / prices / tiers | Identical                                           | Identical                            |
| Share links             | Work until instance/redeploy changes                | Durable                              |

Env validation never breaks the build: values are validated only when present (`src/lib/env.ts`), so CI and Vercel builds pass with no secrets, and each route degrades at runtime instead.

## Security and RLS

- Row Level Security is enabled on every Supabase table. The only public policy is `SELECT` on `reports` (shared links are public by design and contain no PII). `leads`, `notify_signups`, `events`, and `spend_ledger` have **no** anon policies — with RLS on and no policy, anon/authenticated roles can neither read nor write them. All writes go through API routes using the service-role key, which is server-only and never exposed to the browser.
- Lead qualification (`saving > $1,000/mo`) is computed server-side; the client cannot mark itself qualified.
- Prompt-injection boundary: user text is sent only inside a delimited `<workload>` block labelled as data, the system prompt instructs the model to ignore instructions inside it, and output is re-validated against the schema regardless. The model never sees prices, so even a successful injection cannot fabricate savings — at worst it produces draft lines the user then reviews.
- Analytics is a closed event vocabulary (fixed names, no PII props, server strips long/nested values) — arbitrary strings cannot land in the events table.
- Security headers are set in `next.config.ts`. A strict CSP is not set yet (it needs the final origin list); that is a known hardening gap, recorded in [docs/DECISIONS.md](docs/DECISIONS.md).

## What changes at 10,000 reports/day

The engine is not the bottleneck — it is microseconds of arithmetic per line and runs client-side for what-if. The pressure points, in order:

1. **Intake cost and abuse.** 10k reports/day with even half using plain English is ~5k LLM calls/day; at the conservative per-call estimate that is well past a $2 cap, so the cap, model choice, and per-IP limits become a real budget decision, and Upstash (shared counters) stops being optional.
2. **Storage.** In-memory demo mode is out; Supabase with the existing indexes handles 10k rows/day easily, but report JSON should get a retention/archival policy and the public-read policy should be paired with unguessable IDs (already nanoid) plus rate limiting on `/r/[id]` and OG generation.
3. **OG images.** Rendering an image per share fetch is fine at low volume; at scale, cache OG responses at the CDN edge keyed by report ID (reports are immutable, so this is safe).
4. **Email.** Resend volume, bounce handling, and a verified sending domain become operational requirements, plus double-opt-in if notify signups grow.
5. **Price freshness.** A dated snapshot (21 models) is honest for an MVP; at scale it needs a scheduled re-verification job and a visible "prices as of" date with staleness warnings — wrong prices destroy the trust the product sells.

## Limitations (honest)

- **Demo share links are not durable** on serverless hosting (per-instance memory). Real deployments need Supabase keys.
- **Prices are a snapshot** (checked 2026-12-17): 18 of 21 models verified against official pages, 3 marked todo-verify on exact minimum cache tokens only. Prices change; the report is an estimate, not a quote.
- **Quality tiers are judgement**, informed by benchmarks and provider positioning, not a guarantee that a cheaper model will match quality on _your_ workload. The app tells users to validate before switching.
- **Routing easy-share and cache write/read split (5/95) are stated assumptions**, adjustable in what-if, not measurements of the user's traffic.
- **No CSP header yet**; other security headers are set.
- Meterline is fictional; the book-a-call CTA is a placeholder link until a real booking URL is configured.
