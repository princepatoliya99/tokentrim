# Cost engine — Phase 2

Pure, framework-free, deterministic TypeScript. No I/O, no env, no randomness.

Lever order (latest brief; supersedes PRD/SRS waterfall — see `docs/DECISIONS.md`):

0. Baseline on current model
1. Downgrade **or** routing (mutually exclusive per line; compute both, pick higher net saving)
2. Caching on the **resulting** model (real write/read prices)
3. Batch on the batchable share of what remains (stacking documented per provider)
4. Committed capacity: flat 20% off remaining list-price spend

Each lever's marginal saving is sequential, so contributions sum to the total
saving exactly (asserted in tests). Returns a full trace object.
