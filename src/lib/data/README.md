# Data registry

Model registry lives in `models.ts` (re-exported from `index.ts`).
Price audit: `PRICING_SOURCES.md` at repo root. Tier rationale:
`MODEL_TIERS.md` at repo root. Snapshot date is `PRICE_SNAPSHOT_DATE`
in `models.ts`; `todo-verify` models must be re-checked against their
`sourceUrl` before their cache/batch terms are quoted as fact.
