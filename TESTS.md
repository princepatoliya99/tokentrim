# Tests — TokenTrim

## How to run

```bash
npm test              # Vitest, single run (what CI runs)
npm run test:watch    # Vitest watch mode while developing
npm run lint          # ESLint (Next.js config)
npm run typecheck     # tsc --noEmit, strict
npm run build         # production build; must pass with zero env vars
```

Full verification, same as CI:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

## What is tested

Counts below are from the final verification run on 2026-12-16 (see Total).

| Area                    | File(s)                                                                                                                                                                                                                                                                     |               Tests | What it covers                                                                                                                                                                                                                                               |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cost engine             | `src/lib/engine/engine.test.ts`                                                                                                                                                                                                                                             |                  21 | Lever waterfall (downgrade XOR routing), cache/batch disjoint partition (no double count), committed 20%, saving bands (>$1,000 / $50–$1,000 / <$50), edge cases (zero volume, already-cheapest, must-stay-frontier), lever savings summing exactly to total |
| Intake validation       | `src/lib/validation/validation.test.ts`                                                                                                                                                                                                                                     |                  15 | Zod schema for LLM output, malformed/adversarial output rejection, model-name mapping (refuses to guess), inferred-field handling, normalisation                                                                                                             |
| Formatting + receipt UI | `src/lib/format/format.test.ts`, `src/components/ui/receipt.test.tsx`                                                                                                                                                                                                       |                   6 | Money/number formatting, receipt component rendering                                                                                                                                                                                                         |
| Intake UI helpers       | `src/components/intake/can-confirm.test.ts` (6), `src/components/intake/inferred-badge.test.tsx` (1)                                                                                                                                                                        |                   7 | Confirm-button rules, inferred badge rendering                                                                                                                                                                                                               |
| Results UI helpers      | `src/components/results/cta.test.tsx` (7), `src/components/results/waterfall-steps.test.ts` (2)                                                                                                                                                                             |                   9 | CTA band by saving, waterfall step derivation                                                                                                                                                                                                                |
| Demo parser + provider  | `src/lib/llm/demo-parser.test.ts` (3), `src/lib/llm/provider.test.ts` (5)                                                                                                                                                                                                   |                   8 | Heuristic extraction, demo/real/disabled mode decision, cost estimation                                                                                                                                                                                      |
| Server guards           | `src/lib/server/rate-limit.test.ts` (4), `src/lib/server/spend-ledger.test.ts` (3), `src/lib/server/store.test.ts` (4)                                                                                                                                                      |                  11 | Per-IP limits (5/hr, 15/day), daily spend cap reserve/settle                                                                                                                                                                                                 |
| Audit store             | `src/lib/store/use-audit-store.test.ts`                                                                                                                                                                                                                                     |                   8 | Client state for describe → review → report flow                                                                                                                                                                                                             |
| Landing first paint     | `src/components/landing/animated-money.test.tsx` | 1 | Real computed value on first paint, never $0.00 |
| API routes              | `src/app/api/report/route.test.ts` (1: 20/hour/IP then 429 with `retryAfterSeconds`); other route handlers exercised by live smoke tests against the production build (2026-12-16): `/api/health`, `/api/intake` demo extraction, `/api/report` create, `/api/report/[id]`, `/r/[id]` with and without `?d=` share data, `/api/og/[id]` PNG, `/api/lead`, `/api/notify` |               smoke | Intake/report/lead/health route behaviour, demo-mode fallbacks, share-link durability                                                                                                                                                                        |
| End-to-end              | `e2e/sample-flow.spec.ts` (Playwright, `npm run test:e2e`; first run `npx playwright install chromium`)                                                                                                                                                                     | 2 passed 2026-12-16 | Sample → results → create shareable link → public report; describe intake → review in demo mode                                                                                                                                                              |

**Total (2026-12-17):** `npm test` — 16 test files, **87 tests passed** (85 on 2026-12-16, +2 on 2026-12-17: landing first-paint value, `/api/report` rate limit). Playwright e2e — **2 passed** (2026-12-16). Lint, typecheck, and production build all green in the same run.

## Testing philosophy

- The engine and validation layers are pure functions, so they get exact unit tests — including the property that lever savings sum exactly to the total saving. Money maths is never tested by snapshot alone.
- LLM output is treated as untrusted input: validation tests feed it malformed JSON, invented model IDs, out-of-range numbers, and instruction-injection attempts.
- Demo mode is a first-class path, not an afterthought: mode-decision and fallback behaviour are tested so zero-env running cannot silently break.
- UI tests cover decision logic (CTA band, confirm rules, waterfall steps) rather than pixel layout.

## CI

GitHub Actions (`.github/workflows/`) runs on push to `main` and on pull requests: `npm ci` → lint → typecheck → test → build, on Node 22, with `AI_ENABLED=false` for the build step to prove the build needs no real secrets. A red CI run blocks submission — fix it, do not bypass it.

## Known gaps (honest)

- No load testing; scaling notes are in `ARCHITECTURE.md`.
- Lighthouse mobile, local production build, 2026-12-17: Performance ~80 (best run; 73-80 across runs on a shared CPU box), Accessibility 100, Best Practices 100, after fixes (was 69 / 93 / 100).
- Lighthouse mobile, live PageSpeed Insights, 2026-12-20: Performance 100, Accessibility 100, Best Practices 100, SEO 100 on https://tokentrim-ebon.vercel.app (report: https://pagespeed.web.dev/analysis/https-tokentrim-ebon-vercel-app/uvb0hhuoto0onynr965pez?form_factor=mobile). No failing audits; only non-failing diagnostics (render-blocking ~140ms, legacy JS ~14KiB, unused JS ~50KiB).

## Appendix — every automated test by name

Generated from the test files on 2026-12-16. Run unit/UI tests with `npm test`; run e2e with `npm run test:e2e` (first run: `npx playwright install chromium`).

### `e2e/sample-flow.spec.ts` (2 named cases; parameterised cases expand at runtime)
- sample workload to shared report
- describe intake reaches review in demo mode

### `src/components/intake/can-confirm.test.ts` (6 named cases; parameterised cases expand at runtime)
- allows the sample lines
- blocks an unmapped model until the user picks one
- blocks a modelId that is not in the registry
- blocks out-of-range numbers and blank labels
- blocks zero lines and more than ten lines
- one bad line blocks the whole confirm, with a named blocker

### `src/components/intake/inferred-badge.test.tsx` (1 named cases; parameterised cases expand at runtime)
- renders an accessible inferred marker naming the field

### `src/components/results/cta.test.tsx` (7 named cases; parameterised cases expand at runtime)
- is qualified only strictly above $1,000/month
- is mid from $50 to $1,000/month
- is efficient below $50/month, including zero and negative
- qualified: prominent Meterline book-a-call card, panel lead is meterline_call
- mid: email-the-report card, no book-a-call push
- efficient: honest already-efficient state with notify signup
- rejects an invalid email without submitting

### `src/components/results/waterfall-steps.test.ts` (2 named cases; parameterised cases expand at runtime)
- keeps exact lever order and telescopes to the optimised total
- labels the combined step by whichever of downgrade/routing contributed

### `src/components/ui/receipt.test.tsx` (2 named cases; parameterised cases expand at runtime)
- shows old cost struck through and new cost highlighted
- renders an accessible primary button with 44px touch target

### `src/lib/engine/engine.test.ts` (21 named cases; parameterised cases expand at runtime)
- prices requests × (input + output tokens) per 1M
- minTierFor follows the quality matrix
- routing easy shares are the documented assumptions
- qualityBand uses the PRD thresholds
- downgrade picks the cheapest model meeting the minimum tier
- routing is chosen when it saves more than downgrade
- must-stay-frontier lines can still route easy traffic to small
- never increases cost when no lever helps
- caching is priced on the downgraded model, not the original
- batch discount applies only to the batchable share
- cache and batch act on disjoint traffic (no double counting)
- 100% batchable leaves nothing for caching to save on
- 0% prefix means no caching saving, with a stated reason
- no cache support on the resulting model saves nothing and warns
- prefix below the model
- applied lever savings sum exactly to the total saving
- report lever totals sum to the report saving
- top-3 lists cheapest tier-qualifying models with tradeoffs
- zero-volume line costs and saves nothing, without dividing by zero
- what-if overrides replace line percentages
- unknown modelId throws instead of guessing

### `src/lib/format/format.test.ts` (4 named cases; parameterised cases expand at runtime)
- formats money with cents and thousands separators
- formats whole and compact money for headlines and axes
- formats volumes and percentages
- never renders NaN/Infinity to users

### `src/lib/llm/demo-parser.test.ts` (3 named cases; parameterised cases expand at runtime)
- parses the support-bot example into 2 lines with inferred flags
- converts daily volumes and reads stated token counts
- never dead-ends: vague text still yields one fully-inferred line

### `src/lib/llm/provider.test.ts` (5 named cases; parameterised cases expand at runtime)
- AI_ENABLED=false disables intake even with a key
- no key means demo mode; key means real LLM
- maps model names, flags inferred fields, defaults unknown models with a warning
- keeps a catalogue-valid modelId without forcing it inferred
- is positive, grows with input, and stays far under the $2 cap per call

### `src/lib/server/rate-limit.test.ts` (4 named cases; parameterised cases expand at runtime)
- allows up to the limit, then blocks with a retry delay
- resets as the window slides (injected clock)
- enforces the tighter of multiple rules (daily cap)
- checkRateLimit works in memory mode (no Upstash env in tests)

### `src/lib/server/spend-ledger.test.ts` (3 named cases; parameterised cases expand at runtime)
- denies a reservation that would exceed the $2/day cap
- settle adjusts to actual cost and settling 0 releases
- tracks spend per UTC day (injected clock)

### `src/lib/server/store.test.ts` (4 named cases; parameterised cases expand at runtime)
- reports memory storage when Supabase env is absent
- saves and reads back a public report without any lead PII
- round-trips lines and recomputes identical numbers
- rejects malformed share data

### `src/lib/store/use-audit-store.test.ts` (8 named cases; parameterised cases expand at runtime)
- starts with one sensible line
- loadSample loads the two sample lines with real registry models
- resetAll returns to the default single line and clears report state
- persists to localStorage under tokentrim-audit
- rehydrates persisted lines (reload restore)
- add / duplicate / move / remove behave and respect the 10-line cap
- removing the last line resets to one fresh line instead of zero
- editing lines clears a stale reportId

### `src/lib/validation/validation.test.ts` (15 named cases; parameterised cases expand at runtime)
- accepts a well-formed extraction and preserves inferred flags
- accepts a JSON string, including markdown code fences
- rejects malformed output with a fallback signal
- rejects negative tokens, unknown task types and bad ranges
- maps 
- maps partial and exact names
- returns null instead of guessing for vague names
- accepts a valid line and a 1–10 line report request
- rejects 0 lines, 11 lines and out-of-range fields
- intake text is 1–1500 chars
- accepts a lead with optional context
- rejects bad emails, bad spend bands and a filled honeypot
- system prompt lists catalogue IDs, enums and inferred rules
- user prompt delimits the text as data
- JSON schema mirrors the Zod enums and ranges

### Added 2026-12-17
- `src/components/landing/animated-money.test.tsx` — renders the real value immediately, never $0.00
- `src/app/api/report/route.test.ts` — allows 20 reports/hour/IP, then 429 with retryAfterSeconds
