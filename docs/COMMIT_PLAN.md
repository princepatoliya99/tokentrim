# Commit plan — TokenTrim (16–18 Dec 2026)

PP commits and pushes himself; Muse never commits or pushes. The app was built in one AI-assisted pass on 16 Dec after PP overrode the phase-by-phase plan, so these chunks reconstruct the logical layers of the work for review — each chunk is reviewed, tested, and committed on the day shown. **Honesty rules: commit on the real day you do the review, never backdate, never fake a spread of days.** If a chunk slips to the next day, commit it then and let `BUILD_LOG.md` match reality.

Before every commit: `git status` (check nothing secret is staged — no `.env.local`, ever), then run the chunk's check. After each day's commits: `git push` and confirm Vercel/CI status.

## Day 1 — Wed 16 Dec 2026: foundation + data + engine

### Chunk 1 — Foundation and design system

```bash
git add package.json package-lock.json tsconfig.json next.config.ts postcss.config.mjs eslint.config.mjs vitest.config.mts vercel.json .gitignore .env.example .github src/app/layout.tsx src/app/globals.css src/app/icon.svg src/app/design src/components/ui src/components/shared/theme-toggle.tsx src/components/shared/skip-link.tsx src/lib/env.ts src/lib/utils.ts src/lib/motion src/test docs/DESIGN_SYSTEM.md docs/DECISIONS.md
git commit -m "feat: project foundation and receipt design system"
```

Check: `npm run lint && npm run typecheck && npm run build`; screenshot `/design` in light + dark.

### Chunk 2 — Model registry, pricing, tiers

```bash
git add src/lib/data src/lib/types PRICING_SOURCES.md MODEL_TIERS.md
git commit -m "feat: model registry with sourced pricing and quality tiers"
```

Check: spot-check 3 prices against `PRICING_SOURCES.md` sources; confirm todo-verify labels are honest.

### Chunk 3 — Cost engine + tests

```bash
git add src/lib/engine src/lib/format src/lib/validation
git commit -m "feat: deterministic cost engine with lever waterfall"
```

Check: `npm test` — engine 21 + validation 15 green; manually verify one report's lever savings sum to the total.

## Day 2 — Thu 17 Dec 2026: intake + results + backend

### Chunk 4 — Landing and intake

```bash
git add src/app/page.tsx src/app/audit src/components/landing src/components/intake src/lib/store src/lib/llm src/lib/api PROMPTS.md
git commit -m "feat: landing page and manual plus plain-English intake"
```

Check: describe flow (demo parser labelled), manual flow, review screen inferred badges; screenshots of landing, describe, review, manual.

### Chunk 5 — Results, share, OG

```bash
git add src/app/results "src/app/r" src/components/results src/app/not-found.tsx
git commit -m "feat: results receipt with waterfall, what-if, and share view"
```

Check: saving-band CTAs at >$1,000 / $50–$1,000 / <$50 (use what-if or sample data); screenshot results + mobile.

### Chunk 6 — Backend: API, storage, email, guards

```bash
git add src/app/api src/lib/server src/lib/analytics.ts supabase
git commit -m "feat: API routes, Supabase schema with RLS, rate limits, spend cap"
```

Check: zero-env run end to end; share link works; lead submit accepted + logged; health endpoint reports demo mode.

## Day 3 — Fri 18 Dec 2026: docs, tests, polish, submit

### Chunk 7 — Submission docs

```bash
git add README.md ARCHITECTURE.md DEVLOG.md BUILD_LOG.md RETRO.md TESTS.md GTM.md UNIT_ECONOMICS.md CUSTOMER_CONVERSATIONS.md LANDING_COPY.md METRICS.md docs/DEPLOY_GUIDE.md docs/COMMIT_PLAN.md docs/SUBMISSION_CHECKLIST.md
git commit -m "docs: submission documentation and deploy guides"
```

Check: read every file once as a reviewer; fill BUILD_LOG hours, RETRO in own words, TESTS final counts, README live URL + screenshots.

### Chunk 8 — Final polish (only real fixes)

```bash
git add -A
git commit -m "fix: final polish from review pass"
```

Check: full `npm run lint && npm run typecheck && npm test && npm run build`; incognito test of deployed URL; Lighthouse run recorded in `TESTS.md`.

## Matching BUILD_LOG

`BUILD_LOG.md` Day 1 (16 Dec) is factual. Draft entries for 17–18 Dec map to chunks 4–6 and 7–8 above — PP edits them into honest entries with real hours only for work actually done that day. Commit dates, build-log dates, and reality must agree.
