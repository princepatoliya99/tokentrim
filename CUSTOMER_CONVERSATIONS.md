# Customer Conversations

Three conversations held on **2026-12-17**, about 10 minutes each on call.
All three are freshers building projects to get a job, using LLMs in real
projects, with variable monthly LLM spend of approximately **$20-50** each.
Statements below are from my call notes; the common line from all three was
that LLM APIs cost a lot and feel costly for project work.

## 1. Nikhil — Software developer

- **Company stage:** Fresher, building projects to get a job
- **Approx. monthly LLM spend:** Variable, approximately $20-50
- **What he does today:** Uses LLMs in real projects, checks API usage and
  token costs in the OpenAI API dashboard, and has already switched to a
  cheaper LLM once after checking usage.
- **How he judges a cheaper model:** Compares accuracy, response quality, and
  cost across models before switching.
- **Hardest part:** Unpredictable token usage and varying response lengths
  make monthly cost hard to predict.
- **Reaction to TokenTrim:** Expected it to help find cheaper LLMs without
  compromising quality.
- **Most surprising thing:** He had already done a manual model switch, but
  still could not predict next month's bill because response lengths vary.
- **What it changed in the product:** Reinforced showing per-line token
  assumptions (input/output tokens per request) on the receipt, so a user
  like Nikhil can sanity-check the estimate against his dashboard.

## 2. Krish — Full-stack developer

- **Company stage:** Fresher, building projects to get a job
- **Approx. monthly LLM spend:** Variable, approximately $20-50
- **What he does today:** Uses LLMs for projects, discusses monthly LLM
  expenses with his team, and tracks expenses in Google Sheets.
- **What already worked for him:** Shortening prompts and reducing
  unnecessary API calls lowered monthly expenses.
- **How he judges a cheaper model:** Tests cheaper models on real tasks and
  checks team feedback on quality.
- **Hardest part:** Tracking usage across multiple team members.
- **Reaction to TokenTrim:** Expected it to help estimate monthly AI
  expenses and identify potential savings before spending.
- **Most surprising thing:** A spreadsheet plus team discussion is still the
  tracking system — there is no per-person usage view in his workflow.
- **What it changed in the product:** The shareable report link matters for
  team discussion, so the public report keeps models, volumes, and savings
  visible while stripping email and company details.

## 3. Monish — DevOps engineer

- **Company stage:** Fresher, building projects to get a job
- **Approx. monthly LLM spend:** Variable, approximately $20-50
- **What he does today:** Uses LLMs for projects but has not tracked LLM
  costs or usage, and has not tried reducing costs or evaluating cheaper
  models yet.
- **Hardest part:** No specific difficulty reported — cost visibility itself
  is missing.
- **Reaction to TokenTrim:** Expected it to help him understand LLM spending
  and where savings might be possible.
- **Most surprising thing:** He spends in the same $20-50 band as the other
  two without ever having looked at a usage breakdown.
- **What it changed in the product:** The plain-English intake and the
  sample workload exist for users like Monish, who cannot fill a detailed
  form from memory but can describe their project in one sentence.

## Findings

All three said LLM APIs cost a lot for project work, but their maturity
differs: Nikhil actively monitors a provider dashboard and has switched
models; Krish tracks spend in a spreadsheet with his team and has cut cost
by shortening prompts; Monish has not tracked usage at all. Cost visibility
and model-quality comparison are the shared needs. Distinct concerns:
unpredictable token use (Nikhil), usage attribution across teammates
(Krish), and no starting visibility (Monish). These are stated expectations
after seeing TokenTrim, not evidence of adoption or achieved savings.
