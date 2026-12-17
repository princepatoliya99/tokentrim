# Deploy guide — TokenTrim (beginner, click by click)

Simple English. Follow top to bottom. The app works with **zero keys** first (demo mode). Add real services only after the basic deploy works.

> **Golden rule: never paste secrets (keys, tokens, passwords) in chat, in the repo, or in screenshots.** Secrets go only into Vercel's Environment Variables screen or your local `.env.local` file, which is never committed.

## Step 0 — Check the app on your computer

1. Unzip the project. Open a terminal inside the `tokentrim` folder.
2. Check you are in the right folder: `ls` should show `package.json`.
3. Run:
   ```bash
   npm install
   npm run lint
   npm run typecheck
   npm test
   npm run build
   npm run dev
   ```
4. Open http://localhost:3000 — landing page should load. Try `/audit` and make a report. Stop the server with `Ctrl+C`.

If any command fails, fix that first. Do not deploy a broken build.

## Step 1 — Create a public GitHub repo

1. Go to github.com, log in, click **+** (top right) → **New repository**.
2. Name: `tokentrim`. Visibility: **Public** (the submission requires a public repo).
3. Do **not** tick "Add a README" (we already have one). Click **Create repository**.
4. GitHub shows commands. Use the "push an existing repository" ones, but first commit in logical chunks — see [COMMIT_PLAN.md](COMMIT_PLAN.md). The remote command looks like:
   ```bash
   git remote add origin https://github.com/<YOUR-USERNAME>/tokentrim.git
   git push -u origin main
   ```
5. Refresh the GitHub page. Check: README shows, no `.env.local` file anywhere, folders `src/`, `docs/`, `supabase/` are present.

## Step 2 — Deploy on Vercel (zero env vars)

1. Go to vercel.com, log in (use "Continue with GitHub" — easiest).
2. Click **Add New… → Project**.
3. Find `tokentrim` in the list → **Import**.
4. Framework preset should say **Next.js**. Root directory: `./` (leave as is). Build/install commands: leave defaults (`vercel.json` already pins them).
5. **Do not add any environment variables yet.** Click **Deploy**.
6. Wait for "Congratulations" / a live URL like `https://tokentrim-xxxx.vercel.app`.
7. Open that URL in an **incognito/private window**. Test: `/`, `/audit` (describe + manual), make a report, open the share link, toggle dark mode, check on your phone width.
8. Paste the live URL into `README.md`, commit, push. Vercel redeploys automatically on every push to `main`. (Done 2026-12-17: https://tokentrim-ebon.vercel.app)

Demo-mode reminder: with no keys, reports live in server memory. Share links can break after a redeploy. That is expected until Step 3. The intake box uses the labelled demo parser, and lead emails are accepted + logged, not sent.

## Step 3 — Optional: Supabase (durable reports and leads)

Do this if you want share links that survive redeploys.

1. Go to supabase.com → **New project**. Pick a name (`tokentrim`), a strong database password (save it in your password manager), and the nearest region. Wait ~2 minutes for setup.
2. In the left menu click **SQL Editor** → **New query**.
3. Open `supabase/migrations/0001_init.sql` from the repo, copy **all** of it, paste into the editor, click **Run**. You should see "Success".
4. Left menu → **Table Editor**: check tables `reports`, `leads`, `notify_signups`, `events`, `spend_ledger` exist.
5. Left menu → **Project Settings → API**. You need: **Project URL** and the **service_role** key (secret!). The `anon` key is not used by the server.
6. In Vercel: your project → **Settings → Environment Variables**. Add (Production + Preview):
   - `SUPABASE_URL` = Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = service_role key (server-only, never `NEXT_PUBLIC_`)
7. Redeploy: **Deployments → ⋯ on latest → Redeploy** (env changes need a redeploy).
8. Test again in incognito: make a report, copy the share link, redeploy once more, open the link — it should still work.

## Step 4 — Optional: Resend (real lead emails)

1. Go to resend.com, sign up, **API Keys → Create API Key**. Copy it once (you cannot see it again).
2. Sender: for testing you can use Resend's onboarding sender (`onboarding@resend.dev`), but it only sends to **your own** account email — fine for a test, not for real users. For real sending, add and verify your own domain under **Domains** and follow their DNS steps.
3. In Vercel env vars add:
   - `RESEND_API_KEY` = your key
   - `EMAIL_FROM` = your verified sender, e.g. `TokenTrim <reports@yourdomain.com>` (or the onboarding sender for testing)
4. Redeploy. Test: finish a report, submit the email form with your own email, check inbox (and spam).

## Step 5 — Optional: Upstash (shared rate limits + spend cap)

1. Go to upstash.com → **Create Database** (Redis). Pick the free tier and a region near your Vercel region.
2. On the database page, find **REST API**: copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
3. Add both in Vercel env vars. Redeploy.
4. Without Upstash, limits still work per server instance (in-memory). With it, limits are shared correctly across instances.

## Step 6 — Optional: LLM key (real plain-English intake)

1. Get a key from any OpenAI-compatible provider. Cheap, fast, small models are perfect — extraction is a simple job. Options people commonly use: OpenAI (small mini-class model), Groq, Together, OpenRouter, DeepSeek. Check the provider's current pricing page yourself; pick their cheapest model that returns JSON reliably. Set a spending limit in the provider dashboard too.
2. In Vercel env vars add:
   - `LLM_API_KEY` = your key
   - `LLM_MODEL` = the exact model name from the provider (do not leave the placeholder default)
   - `LLM_BASE_URL` = provider's OpenAI-compatible base URL (only if not OpenAI; default is `https://api.openai.com/v1`)
   - `LLM_DAILY_BUDGET_USD` = `2` (default; hard cap, max 5)
   - `AI_ENABLED` = `true` (set `false` any time to switch intake off cleanly)
3. Redeploy. Test `/audit` describe step: the demo label should be gone and extraction should handle messier text. Also test a nonsense input — it should still land on the review screen with warnings, never crash.

## Step 7 — Final env var table (where each goes)

All of these go in **Vercel → Project → Settings → Environment Variables** (Production + Preview), or locally in `.env.local`. None are required for demo mode.

| Variable                            | From                          | Notes                                                        |
| ----------------------------------- | ----------------------------- | ------------------------------------------------------------ |
| `NEXT_PUBLIC_SITE_URL`              | Your Vercel URL               | Set after first deploy, then redeploy. Fixes share/OG links. |
| `SUPABASE_URL`                      | Supabase → Settings → API     | Project URL                                                  |
| `SUPABASE_ANON_KEY`                 | Supabase → Settings → API     | Reserved; server does not use it                             |
| `SUPABASE_SERVICE_ROLE_KEY`         | Supabase → Settings → API     | SECRET. Server-only. Bypasses RLS.                           |
| `RESEND_API_KEY`                    | Resend → API Keys             | SECRET                                                       |
| `EMAIL_FROM`                        | Resend verified sender/domain | Onboarding sender only emails yourself                       |
| `UPSTASH_REDIS_REST_URL`            | Upstash database page         | REST API section                                             |
| `UPSTASH_REDIS_REST_TOKEN`          | Upstash database page         | SECRET                                                       |
| `LLM_API_KEY`                       | Your LLM provider             | SECRET                                                       |
| `LLM_PROVIDER`                      | You choose                    | Label only                                                   |
| `LLM_MODEL`                         | Provider's model list         | Exact name, cheap model                                      |
| `LLM_BASE_URL`                      | Provider docs                 | Only if not OpenAI                                           |
| `AI_ENABLED`                        | `true` / `false`              | Kill switch for intake                                       |
| `LLM_DAILY_BUDGET_USD`              | `2`                           | Hard daily cap, max 5                                        |
| `METERLINE_BOOKING_URL`             | Your booking link             | Placeholder until real                                       |
| `NEXT_PUBLIC_METERLINE_BOOKING_URL` | Same link                     | Public copy shown in UI                                      |

## Step 8 — Final checks

1. Incognito window: `/`, `/audit`, `/results`, share link `/r/...`, dark mode, mobile width.
2. Paste a share link into a chat app or link-preview tool — OG image should render.
3. `README.md` live URL is real, screenshots added. (Done 2026-12-17.)
4. GitHub repo is public and the latest commit is pushed.
5. No secret in the repo: search GitHub for `sk-`, `service_role`, `.env` — only `.env.example` (empty values) should exist.

If something breaks after adding keys: remove the last keys you added, redeploy, and confirm demo mode works again. Then re-add one service at a time.
