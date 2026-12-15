# LLM intake — Phase 6

Server-side only. The LLM parses plain-English workload text into structured
JSON; it never does cost math. Limits (latest brief): 1,500 chars max input,
8s timeout, one retry max, 5/hr + 15/day per IP, $2/day global spend cap with
manual-form fallback (`{ fallback: "manual" }`), `AI_ENABLED=false` disables
cleanly. Output is Zod-validated; fields are marked stated vs inferred.
Full prompts go in `PROMPTS.md`.
