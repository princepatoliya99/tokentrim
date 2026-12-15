# Go-to-market — TokenTrim by Meterline

_This is a plan, not results. No launch has happened and no user numbers below are claimed as achieved._

## Who it is for

The first user is a Founding Engineer (or Head of Engineering) at a seed-to-Series-A startup, 5–50 people, whose product calls LLM APIs in production and whose monthly bill has crossed roughly $2,000–$20,000 — big enough to hurt, small enough that nobody owns FinOps. They picked a frontier model early because it worked and never revisited it. TokenTrim's promise is narrow and checkable: in two minutes, an itemised receipt of what each savings lever is worth on _their_ workload, with sourced prices and stated assumptions.

## The trigger moment

People do not search for cost tools on a calm Tuesday. They search when the bill lands: a month-end invoice that jumped, a finance question in standup ("why is AI spend up 40%?"), a usage alert, or a board/ investor update where margins get scrutinised. A second trigger is a model launch — every cheaper model makes teams wonder if they should switch. All copy should speak to the invoice moment: "Your AI bill, audited." Their searches: "reduce OpenAI API costs", "GPT-4 vs cheaper model quality", "prompt caching savings", "batch API discount worth it".

## First 100 users in 30 days, zero budget

**Week 1 — hand-to-hand (target: 20 audits, 5 conversations).** Personally message 30–40 builders I already have a path to — indie hackers, startup engineers, hackathon and college-startup contacts — with one specific ask: "Send me your rough model + monthly volume, I'll run the audit and send the receipt." Doing it _for_ them removes friction and produces the first real reports and corrections to inferred defaults.

**Week 2 — communities (target: 40 more audits).** Share in places where LLM bills are already discussed: r/LocalLLaMA and r/SaaS-style threads about API costs, Indie Hackers, relevant Discord/Slack servers for AI builders, and Hacker News as a Show HN framed around the no-double-count engine and sourced prices — the technical honesty is the hook for that audience. Each post leads with one concrete finding, not a feature list, and links to a sample report.

**Week 3 — searchable surface (target: 25 more).** Publish two short, genuinely useful pages: a dated model-price comparison (the registry already exists — 21 models with sources) and a "caching vs batch vs routing" explainer with the partition maths. These match bill-spike searches and keep working after launch week.

**Week 4 — loop, not push (target: 15 more, plus repeats).** Every report is shareable with an OG receipt image; the share prompt appears at the moment of surprise ("you could save $X/mo"), which is when people actually forward things. Price-drop notify signups give a reason to email again when a model price changes — each price drop is a free, relevant re-engagement. Ask every happy user one question: "Who else is paying a bill like this?"

## The one channel only Meterline can run

Meterline can do what a standalone tool cannot: **put the audit inside the bill itself** — a monthly "waste report" attached to every invoice and usage alert, generated from actual usage, with a one-click path to act through Meterline credits. A generic tool must beg for attention at the trigger moment; Meterline already owns it and already has the data, so the audit needs no form. That distribution, not the calculator, is the moat; the free tool is the top of that funnel.

## Week-1 numbers to watch (targets, not results)

- 30–40 personal outreaches sent; ≥10 replies; ≥5 real audits run for real workloads.
- ≥3 customer conversations completed and written up honestly.
- Landing → audit-start ≥25%; audit-start → report ≥50% (the review step is the suspected drop-off).
- ≥2 reports shared publicly; ≥1 report with saving >$1,000/mo (a sales-qualified report — see `METRICS.md`).
- Every inferred-field correction logged; top corrected field fixed in prompt/defaults by end of week 1.

If week 1 yields no report above $1,000/mo, shift outreach up-market. If people abandon at review, fix intake quality, not traffic.
