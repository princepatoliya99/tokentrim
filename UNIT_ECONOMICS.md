# Unit economics — TokenTrim by Meterline

_All figures are stated assumptions for planning, not measured results. Meterline is fictional; the point is to show the maths and what would have to be true._

## The model in one paragraph

TokenTrim is free. It makes money only if Meterline sells committed capacity / credits to teams whose audits show large savings. Funnel: report → sales-qualified report (saving >$1,000/mo) → call → paying customer. Everything below hangs off assumed spend, take rate, and conversion.

## Revenue per customer (assumptions labelled)

- **Assumed customer LLM spend:** $10,000/month (a mid-size startup running production AI features; the audit's qualified band starts at $1,000/mo _saving_, which implies spend well above that).
- **Assumed Meterline take:** 15% of spend flowing through Meterline (committed-capacity margin / credits spread). This is an assumption to validate, not a market fact.
- **Revenue per customer:** $10,000 × 15% = **$1,500/month = $18,000/year**.
- **$1M ARR therefore needs:** $1,000,000 ÷ $18,000 ≈ **56 customers**. Sensitivity: $5,000/mo spend → ~111 customers; $20,000/mo → ~28; 10% take → ~83; 20% → ~42. This is a "dozens of real customers" business, so report _quality_ matters more than raw traffic.

## Cost to serve the free tool

The audit is nearly free to run: deterministic engine, serverless hosting, LLM intake hard-capped at $2/day (max $5) — worst case ~$60–150/month under abuse; the manual form costs nothing. The real cost is human follow-up, which is why only >$1,000/mo reports earn a call prompt; $50–$1,000 gets email capture; <$50 gets an honest "already efficient" plus notify signup.

## CAC by channel (zero-budget first)

- **Personal outreach / done-for-you audits:** cash CAC ≈ $0; time CAC is the constraint (roughly 20–30 minutes per real audit including follow-up). Sustainable for the first dozens of reports, not thousands.
- **Communities (Reddit, Indie Hackers, Show HN, Discord/Slack):** cash ≈ $0, conversion spiky; discovery and credibility, not pipeline.
- **Searchable price/explainer pages:** cash ≈ $0, slow compounding; the dated 21-model registry is the asset.
- **Meterline invoice/usage-alert channel:** effectively $0 incremental CAC and the highest intent, because it reaches existing spenders at the trigger moment with their real usage — but it only exists once Meterline has customers, so it cannot be the first channel.
- **Paid ads:** not yet. At $18,000/year per customer paid CAC could eventually work, but buying traffic before proving report→call→paid conversion wastes money.

## Conversion maths: what has to be true

Work backwards from 56 customers. Assume (to be validated) 25% of sales calls become customers, and 20% of sales-qualified reports become calls:

- 56 customers ÷ 25% = **224 calls**
- 224 calls ÷ 20% = **1,120 sales-qualified reports** (saving >$1,000/mo)
- If 10% of all reports are sales-qualified: **11,200 reports** total. At 20% qualified: 5,600 reports.

That is ~22 qualified reports/week for a year — imaginable with the invoice channel, very hard from community posts alone. If call→paid is only 10%, it jumps to 560 calls and 2,800 qualified reports: fix qualification or targeting, not traffic. At $20,000/mo average spend, every requirement halves.

## Conditions for $1M ARR

1. **Spend concentration:** customers averaging ~$10k/mo LLM spend (or fewer, larger ones) — the audit must reach teams past the bill-shock threshold, not hobby projects.
2. **A real 15%-ish take:** committed-capacity pricing must actually leave that margin after provider costs; if the true take is 5%, the customer count triples to ~167 and the model needs rethinking.
3. **Qualified-report flow:** roughly 20+ sales-qualified reports per week sustained, which almost certainly requires the Meterline invoice/alert channel or partnerships, not just free-tool traffic.
4. **Retention:** spend must keep flowing through Meterline month after month; if customers take the audit, switch models themselves, and leave, revenue per customer collapses to a one-off. The recurring waste report and price-drop alerts exist to prevent exactly that.
5. **Trust maintained:** prices stay sourced and dated, savings never double-counted. One inflated report shared publicly costs more than any single deal earns.
