# Model quality tiers

Tiers are **per task type**: the same model can be frontier for
classification and merely efficient for multi-step agents. The engine
uses them to decide which cheaper models may replace a workload's
current model without dropping below the quality the user asked for.

## Definitions

- **T1 — frontier.** Among the strongest models available for this task
  type at the snapshot date. Safe default when quality must not drop.
- **T2 — strong.** Close to frontier on this task type; the usual
  downgrade target for "good enough" workloads.
- **T3 — efficient.** Clearly below frontier on hard reasoning, but
  reliable for well-scoped work of this type.
- **T4 — lightweight.** Only for simple, high-volume, easily checked
  work of this type; expect visible quality loss on anything subtle.

Task types: `chat`, `classification-extraction`, `summarisation`,
`code-generation`, `rag-qa`, `agentic-multi-step`.

## Placement method

Primary evidence, in order: (1) Artificial Analysis Intelligence Index
v5 standings as reported in December 2026 coverage of the leaderboard
(Claude Fable 5.2 ≈ 65, GPT-6.3 Astra ≈ 64, Gemini 4 Neon ≈ 62,
Gemini 4 Carbon ≈ 60, Claude Opus 5.5 ≈ 59, GPT-6.2 Sol ≈ 57,
Claude Sonnet 5.5 ≈ 55, Gemini 4 Hydrogen ≈ 54, GPT-6.1 Terra ≈ 51,
Claude Haiku 5.5 ≈ 37, DeepSeek V4.1 Flash ≈ 32, GPT-6 Luna ≈ 28,
DeepSeek V4 Pro ≈ 23, Gemini 3.5 Flash-Lite ≈ 12);
(2) provider positioning on official model/pricing pages (e.g.
Anthropic: Fable for demanding reasoning/long-horizon agents, Opus for
agentic coding, Sonnet for speed/intelligence balance, Haiku for
classification/extraction/routing; Google: Carbon most capable
reasoning, Neon frontier intelligence with fast completion, Hydrogen
everyday coding/agents, Flash-Lite high-volume simple processing);
(3) explicit judgment where no direct benchmark was retrieved
(Mistral and Groq-hosted open models — see notes).

Rough mapping for hard tasks (code, agents): Index ≥58 → T1,
50-57 → T2, 30-49 → T3, <30 → T4. For easier, more checkable tasks
(classification/extraction, summarisation, RAG QA) most models shift
one tier up, because small models are disproportionately reliable
there; chat sits between the two. These are planning tiers for cost
advice, not benchmark claims — the app tells users to validate on
their own workload before switching.

## Tiers per model

| Model                 | Chat | Classification / extraction | Summarisation | Code generation | RAG QA | Agentic multi-step |
| --------------------- | ---- | --------------------------- | ------------- | --------------- | ------ | ------------------ |
| GPT-6.3 Astra         | T1   | T1                          | T1            | T1              | T1     | T1                 |
| GPT-6.2 Sol           | T2   | T1                          | T1            | T2              | T1     | T2                 |
| GPT-6.1 Terra         | T2   | T1                          | T1            | T2              | T2     | T2                 |
| GPT-6 Luna            | T3   | T2                          | T3            | T4              | T3     | T4                 |
| Claude Fable 5.2      | T1   | T1                          | T1            | T1              | T1     | T1                 |
| Claude Opus 5.5       | T1   | T1                          | T1            | T1              | T1     | T1                 |
| Claude Sonnet 5.5     | T2   | T1                          | T1            | T2              | T1     | T2                 |
| Claude Haiku 5.5      | T3   | T2                          | T2            | T3              | T3     | T4                 |
| Gemini 4 Neon         | T1   | T1                          | T1            | T1              | T1     | T1                 |
| Gemini 4 Carbon       | T1   | T1                          | T1            | T1              | T1     | T1                 |
| Gemini 4 Hydrogen     | T2   | T1                          | T1            | T2              | T1     | T2                 |
| Gemini 3.5 Flash-Lite | T4   | T3                          | T3            | T4              | T4     | T4                 |
| Mistral Large 4       | T2   | T1                          | T1            | T2              | T2     | T2                 |
| Magistral Medium      | T2   | T2                          | T2            | T2              | T3     | T3                 |
| Mistral Small 4       | T3   | T2                          | T2            | T3              | T3     | T4                 |
| Ministral 3 (3B)      | T4   | T3                          | T4            | T4              | T4     | T4                 |
| DeepSeek V4 Pro       | T3   | T2                          | T3            | T3              | T3     | T4                 |
| DeepSeek V4.1 Flash   | T3   | T2                          | T2            | T3              | T3     | T3                 |
| GPT-OSS 120B on Groq  | T3   | T2                          | T3            | T3              | T3     | T4                 |
| Qwen3.8 27B on Groq   | T3   | T2                          | T2            | T2              | T3     | T3                 |
| GPT-OSS 20B on Groq   | T4   | T3                          | T3            | T4              | T4     | T4                 |

## Judgment notes (no direct benchmark retrieved)

- **Mistral Large 4 / Magistral Medium / Small 4 / Ministral 3 3B** —
  placed by provider positioning and price class relative to benchmarked
  peers, not by a retrieved leaderboard score. Large 4 is Mistral's
  flagship (reasoning, coding, agents, 1M context) but priced like a
  mid-tier model, so it is T2 for hard tasks rather than T1;
  Magistral Medium is the reasoning-specialist mid; Small 4 is the
  cost-sensitive production model; Ministral 3B is edge/lightweight.
- **GPT-OSS 120B / 20B and Qwen3.8 27B on Groq** — placed by size
  class and provider positioning. Qwen3.8 27B gets T2 for code on
  judgment (Qwen family's coding strength) without a retrieved
  per-model benchmark; treat as the least certain placement here.
- **DeepSeek V4.1 Flash above V4 Pro** — deliberate: independent
  Index reporting puts Flash (≈32) well ahead of the older Pro
  snapshot (≈23), including on coding/agent sub-benchmarks, despite
  Pro's higher price. Pro keeps a relatively better classification
  tier on knowledge-strength grounds.
- **Haiku 5.5 / Luna / Flash-Lite on easy tasks** — T2/T3 for
  classification and summarisation reflects provider positioning for
  exactly those jobs, not general intelligence scores.

## Sources

- Artificial Analysis leaderboard: https://artificialanalysis.ai/leaderboards/models
  (Index v5 standings as reported 2026-12-14/15; scores above are
  rounded and effort-dependent.)
- Anthropic models overview / pricing: https://platform.claude.com/docs/en/models/overview
- OpenAI pricing / model pages: https://developers.openai.com/api/docs/pricing
- Google Gemini pricing (model positioning blurbs): https://ai.google.dev/gemini-api/docs/pricing
- Mistral pricing / model docs: https://docs.mistral.ai/inference/pricing
- DeepSeek models & pricing: https://api-docs.deepseek.com/quick_start/pricing/
- Groq supported models: https://console.groq.com/docs/models
