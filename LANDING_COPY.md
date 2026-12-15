# Landing copy — TokenTrim

Canonical copy for the landing page. Hero ≤10 words, subhead ≤25 words. Proof below is **mocked** and labelled as such everywhere it appears — Meterline is fictional and no real customers exist yet.

## Hero

**Headline (9 words):** Find the cheapest model that still does the job.

**Subhead (25 words):** Describe your AI workload in plain English. Get an itemised receipt showing what you spend, what you could spend, and exactly where the difference is.

**Primary CTA:** Audit my AI bill — free

**Secondary CTA:** See a sample report

**Microcopy under CTA:** Two minutes. No signup to see your numbers. Prices sourced and dated.

## How it works (3 steps)

1. **Describe it.** "Support bot on a frontier model, 40k chats a month, long system prompt." Plain English, or a short form if you prefer.
2. **Review it.** We show exactly what we understood. Anything we guessed is badged "inferred" — correct it before any maths happens.
3. **Read the receipt.** Current spend, optimised spend, and what each lever — downgrade or routing, caching, batch, committed capacity — is worth, line by line.

## Mocked proof (labelled)

> ⚠️ **MOCKED PROOF — illustrative only, not real customers.** Replace with real, permissioned quotes after customer conversations, or remove.

- _"[Mocked] We were paying frontier prices for what turned out to be classification work. The receipt made it obvious in one screen." — Mocked quote, fictional engineering lead_
- _"[Mocked] I trusted it because it showed its working — and told us we were already efficient on one workload." — Mocked quote, fictional founder_
- _Mocked stat strip: "21 models priced · every price sourced · savings never double-counted" (the first two are factual about the registry; keep only while true)._

## Saving-band CTA copy

- **Saving over $1,000/mo:** "This is worth a conversation. Book a free Meterline call and we'll walk the receipt line by line." → CTA: Book a call
- **Saving $50–$1,000/mo:** "Want this receipt in your inbox, with price-drop alerts for your models?" → CTA: Email me the report
- **Saving under $50/mo:** "Honestly? You're already efficient. We'll only email you if a price drop changes that." → CTA: Notify me on price drops

## FAQ

**1. Is it really free? What's the catch?**
The audit is free and needs no signup. Meterline makes money only if teams with large savings choose to buy committed capacity through it — which is why the report shows the self-serve cost separately, before any committed-capacity discount. If you save money without us, the receipt still did its job.

**2. Is my data stored?**
Your workload description and the report it generates, so your share link works. If you ask for the report by email or book a call, we store that email with the report. Public share links never show your email. Don't paste API keys or customer data into the description — we only need model, volume, and rough token sizes.

**3. How accurate is this?**
It's an estimate built from dated list prices (21 models, sources in the repo), your stated volumes, and stated assumptions — for example, caching assumes 5% cache writes / 95% reads, and routing assumes a share of "easy" requests per task type. Every assumption is shown on the report and adjustable in what-if. Savings are calculated conservatively: caching and batch are never counted on the same request.

**4. Will a cheaper model hurt my quality?**
It can — that's why models are tiered per task type and you choose the quality bar ("must stay frontier", "good enough", "cheapest that works"). The report only suggests models that meet your bar, and you should still validate on your own workload before switching. We'd rather show a smaller saving you can trust.

**5. What if I'm already on the cheapest setup?**
Then the receipt says so. If your possible saving is under $50/month, we tell you you're already efficient and offer price-drop alerts instead of a sales call. An audit that always finds savings isn't an audit.

**6. Do you need my API keys or billing login?**
No. Never paste keys anywhere. Model name, rough monthly volume, and typical prompt/response size are enough; anything we infer is badged for you to correct.

## Footer line

TokenTrim by Meterline. Prices snapshot-dated and sourced; estimates, not quotes. Validate before you switch.
