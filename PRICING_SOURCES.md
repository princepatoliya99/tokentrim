# Pricing sources

Snapshot date: **2026-12-16**. All prices USD per 1M tokens, Standard /
paid tier, short-context rate where a provider splits by prompt length.
Prices were read from the official provider pages linked per row on the
snapshot date. Cache-write is the shortest-TTL write rate where a
provider offers several (longer-TTL rates are in the model notes in
`src/lib/data/models.ts`). Regional/data-residency uplifts, tool fees,
storage fees and free tiers are not modelled.

## Registry (21 models, 6 providers)

Every row below was checked on **2026-12-16** against the official
source URL in that row; rows marked `todo-verify` had their headline
input/output price read from that page, but a secondary cache/batch
term could not be confirmed there (see the TODO checklist below).

| Model                                           | Provider           | Family   | Input | Output | Cache write | Cache read | Batch discount | Min cache tokens | Verification | Source                                                               |
| ----------------------------------------------- | ------------------ | -------- | ----: | -----: | ----------: | ---------: | -------------: | ---------------: | ------------ | -------------------------------------------------------------------- |
| GPT-6.3 Astra (`gpt-6.3-astra`)                 | OpenAI             | flagship |    $8 |    $40 |         $10 |       $0.4 |            50% |             1024 | todo-verify  | [official](https://developers.openai.com/api/docs/pricing)           |
| GPT-6.2 Sol (`gpt-6.2-sol`)                     | OpenAI             | mid      |    $2 |    $10 |        $2.5 |       $0.1 |            50% |             1024 | verified     | [official](https://developers.openai.com/api/docs/pricing)           |
| GPT-6.1 Terra (`gpt-6.1-terra`)                 | OpenAI             | mid      |    $1 |     $5 |       $1.25 |      $0.05 |            50% |             1024 | todo-verify  | [official](https://developers.openai.com/api/docs/pricing)           |
| GPT-6 Luna (`gpt-6-luna`)                       | OpenAI             | small    |  $0.1 |   $0.5 |      $0.125 |      $0.01 |            50% |             1024 | todo-verify  | [official](https://developers.openai.com/api/docs/pricing)           |
| Claude Fable 5.2 (`claude-fable-5-2`)           | Anthropic          | flagship |    $8 |    $40 |         $10 |       $0.2 |            50% |              512 | verified     | [official](https://platform.claude.com/docs/en/about-claude/pricing) |
| Claude Opus 5.5 (`claude-opus-5-5`)             | Anthropic          | flagship |    $4 |    $20 |          $5 |       $0.2 |            50% |              512 | verified     | [official](https://platform.claude.com/docs/en/about-claude/pricing) |
| Claude Sonnet 5.5 (`claude-sonnet-5-5`)         | Anthropic          | mid      |    $2 |    $10 |        $2.5 |       $0.1 |            50% |              512 | verified     | [official](https://platform.claude.com/docs/en/about-claude/pricing) |
| Claude Haiku 5.5 (`claude-haiku-5-5`)           | Anthropic          | small    |  $0.1 |   $0.5 |      $0.125 |      $0.01 |            50% |              512 | verified     | [official](https://platform.claude.com/docs/en/about-claude/pricing) |
| Gemini 4 Neon (`gemini-4-neon`)                 | Google Gemini      | flagship |    $3 |    $15 |           — |      $0.15 |            50% |             4096 | verified     | [official](https://ai.google.dev/gemini-api/docs/pricing)            |
| Gemini 4 Carbon (`gemini-4-carbon`)             | Google Gemini      | flagship |    $4 |    $20 |           — |       $0.2 |            50% |             4096 | verified     | [official](https://ai.google.dev/gemini-api/docs/pricing)            |
| Gemini 4 Hydrogen (`gemini-4-hydrogen`)         | Google Gemini      | mid      |  $1.5 |   $7.5 |           — |     $0.075 |            50% |             4096 | verified     | [official](https://ai.google.dev/gemini-api/docs/pricing)            |
| Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`) | Google Gemini      | small    |  $0.3 |   $2.5 |           — |      $0.03 |            50% |             4096 | todo-verify  | [official](https://ai.google.dev/gemini-api/docs/pricing)            |
| Mistral Large 4 (`mistral-large-4`)             | Mistral            | flagship |  $0.7 |   $2.1 |           — |      $0.07 |            50% |               64 | verified     | [official](https://docs.mistral.ai/inference/pricing)                |
| Magistral Medium (`magistral-medium`)           | Mistral            | mid      |    $2 |     $5 |           — |       $0.2 |            50% |               64 | todo-verify  | [official](https://docs.mistral.ai/inference/pricing)                |
| Mistral Small 4 (`mistral-small-4`)             | Mistral            | small    | $0.15 |   $0.6 |           — |     $0.015 |            50% |               64 | todo-verify  | [official](https://docs.mistral.ai/inference/pricing)                |
| Ministral 3 (3B) (`ministral-3-3b`)             | Mistral            | small    |  $0.1 |   $0.1 |           — |      $0.01 |            50% |               64 | todo-verify  | [official](https://docs.mistral.ai/inference/pricing)                |
| DeepSeek V4 Pro (`deepseek-v4-pro`)             | DeepSeek           | flagship | $1.32 |  $3.96 |           — |     $0.044 |              — |               64 | verified     | [official](https://api-docs.deepseek.com/quick_start/pricing/)       |
| DeepSeek V4.1 Flash (`deepseek-flash`)          | DeepSeek           | small    |  $0.3 |   $1.2 |           — |     $0.006 |              — |               64 | verified     | [official](https://api-docs.deepseek.com/quick_start/pricing/)       |
| GPT-OSS 120B on Groq (`openai/gpt-oss-120b`)    | Groq (open models) | flagship | $0.33 |  $0.71 |           — |     $0.165 |            50% |             1024 | todo-verify  | [official](https://console.groq.com/docs/models)                     |
| Qwen3.8 27B on Groq (`qwen/qwen3.8-27b`)        | Groq (open models) | mid      |  $0.8 |     $4 |           — |          — |              — |                — | todo-verify  | [official](https://console.groq.com/docs/models)                     |
| GPT-OSS 20B on Groq (`openai/gpt-oss-20b`)      | Groq (open models) | small    | $0.17 |  $0.36 |           — |     $0.085 |            50% |             1024 | todo-verify  | [official](https://console.groq.com/docs/models)                     |

## Cache / batch terms by provider

- **OpenAI** — prompt caching with paid cache writes (30m rate in the
  registry; 12h writes cost 2x the 30m rate) and discounted cached
  input; minimum cacheable prefix 1,024 tokens for GPT-5.6-and-later
  models. Batch stated at 50% of Standard on the GPT-6.2 Sol model
  page; the same discount is applied to the other GPT-6 models pending
  per-model confirmation (see TODO list). Prompts over 272K input
  tokens are billed at higher long-context rates — not modelled.
- **Anthropic** — 5-minute cache write 1.25x input (registry rate),
  1-hour write 2x; cache reads 0.025x (Fable 5.2), 0.05x (Opus 5.5,
  Sonnet 5.5) or 0.1x (Haiku 5.5) of input; minimum cacheable prompt
  512 tokens for all four registry models. Message Batches API: 50%
  off input and output, and the batch discount stacks with prompt
  caching. Haiku 5.5 rates in the registry are for prompts up to
  100K tokens (5x rates above that).
- **Google Gemini** — paid tier; Gemini 4 models use implicit caching
  only (no explicit cache objects, no cache-write fee listed at
  snapshot; Google has announced cache writes at 1.25x input from
  2027-01-12). Batch API tables are exactly 50% of Standard for every
  registry model. Flash-Lite context caching also carries a storage
  fee ($1.00/1M tokens/hour) that the engine does not model.
- **Mistral** — cached input billed at 10% of input for most models
  (explicitly listed for Mistral Large 4; the pricing page shows '-'
  for the other registry models, hence their TODO-VERIFY status).
  Cache blocks are 64 tokens; prompts under 64 tokens do not hit.
  Batch processing at a 50% discount. Regional inference +10% not
  modelled.
- **DeepSeek** — only two API models exist (V4 Pro, V4.1 Flash), so
  this provider has no separate mid tier; Flash is the small/efficient
  option and, on current independent benchmarks, also the stronger
  model (see MODEL_TIERS.md). Registry uses **peak** rates
  (01:00-04:00 and 06:00-10:00 UTC, Mon-Fri excl. Chinese holidays);
  off-peak is exactly half. Cache-hit input is the cache-read rate; no
  cache-write fee and no batch API are listed on the pricing page, so
  `supportsBatch` is false rather than assumed.
- **Groq (open models)** — Groq's Llama 3.3 70B and Llama 3.1 8B are
  Enterprise-only ("Contact Sales") on the official models page, with
  no public per-token price, so no Llama price is quoted. The registry
  instead uses Groq's publicly priced open models (GPT-OSS 120B/20B,
  Qwen3.8 27B preview). Prompt caching: 50% discount on cached input,
  GPT-OSS models only, automatic, expires after ~2h idle. Batch API:
  50% discount, and it does **not** stack with the cache discount.
  Qwen3.8 27B appears in neither supported list in the fetched docs.

## TODO-VERIFY checklist

Re-check each item on the official page before quoting its cache/batch
terms as fact. Input/output prices for these models _were_ read from
the official page; only the flagged term is unconfirmed.

- [ ] **GPT-6.3 Astra** — Short-context (<=272K) Standard rate; long-context 2x input/1.5x output. Cache write = 30m rate (12h = $20). Batch 50% not explicitly confirmed for this model in fetched text — TODO-VERIFY. Check: https://developers.openai.com/api/docs/pricing
- [ ] **GPT-6.1 Terra** — Cache write = 30m (12h $2.50). Batch 50% assumed from family — TODO-VERIFY on model page. Check: https://developers.openai.com/api/docs/pricing
- [ ] **GPT-6 Luna** — Cache write = 30m (12h $0.25). >272K: input/cache 2x, output 1.5x. Batch 50% — TODO-VERIFY. Check: https://developers.openai.com/api/docs/pricing
- [ ] **Gemini 3.5 Flash-Lite** — Context caching $0.03 + storage $1.00/1M tokens/hour (storage not modelled). Batch $0.15/$1.25. Min cache tokens not confirmed for this model — 4096 is conservative placeholder, TODO-VERIFY. Check: https://ai.google.dev/gemini-api/docs/pricing
- [ ] **Magistral Medium** — Pricing page shows '-' for cached input; cache read set to 10% of input per Mistral prompt-caching docs ('most models') — TODO-VERIFY this model is included. Check: https://docs.mistral.ai/inference/pricing
- [ ] **Mistral Small 4** — Pricing page shows '-' for cached input; cache read = 10% of input per caching docs — TODO-VERIFY. Check: https://docs.mistral.ai/inference/pricing
- [ ] **Ministral 3 (3B)** — Pricing page shows '-' for cached input; cache read = 10% of input per caching docs — TODO-VERIFY. Check: https://docs.mistral.ai/inference/pricing
- [ ] **GPT-OSS 120B on Groq** — Groq Llama 3.3 70B/3.1 8B are Enterprise 'Contact Sales' with no public price, so publicly priced open models are used for this provider slot. Cache read = 50% discount per Groq prompt-caching docs. Exact min cache tokens (docs range 128-1024) TODO-VERIFY; 1024 conservative. Batch 50%, does not stack with cache. Check: https://console.groq.com/docs/models
- [ ] **Qwen3.8 27B on Groq** — Preview model on Groq. Not in Groq prompt-caching supported list and not in Batch API supported list in fetched docs — supportsCache/Batch=false, TODO-VERIFY if added. Check: https://console.groq.com/docs/models
- [ ] **GPT-OSS 20B on Groq** — Cache read = 50% discount. Exact min cache tokens TODO-VERIFY (1024 conservative). Batch 50%, no cache stacking. Check: https://console.groq.com/docs/models
- [ ] **Groq Llama pricing** — if Groq publishes public Llama rates
      again, add Llama 3.3 70B / 3.1 8B. Check: https://console.groq.com/docs/models
- [ ] **Gemini 4 cache writes from 2027-01-12** — add cache-write
      pricing (announced 1.25x input) when it takes effect. Check:
      https://ai.google.dev/gemini-api/docs/pricing
