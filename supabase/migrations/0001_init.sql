-- TokenTrim — initial schema (reports, leads, notify signups, events,
-- spend ledger).
--
-- Setup:
--   1. Create a Supabase project.
--   2. Run this file in the SQL editor (or `supabase db push` with the
--      Supabase CLI linked to the project).
--   3. Set SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in the app env
--      (service role is server-only and bypasses RLS; never expose it
--      to the browser). SUPABASE_ANON_KEY is not used by the server.
--
-- Security model:
--   - RLS is enabled on every table.
--   - The ONLY anon/public policy is SELECT on reports, so a shared
--     report link can be read publicly. Reports contain workload
--     lines + engine results, never lead PII.
--   - leads / notify_signups / events / spend_ledger have NO anon
--     policies: with RLS on and no policy, anon and authenticated
--     roles can neither read nor write them. All writes go through
--     the server with the service-role key.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- reports: public, immutable audit results
-- ---------------------------------------------------------------------
create table if not exists public.reports (
  id             text primary key,               -- nanoid(12) from the app
  created_at     timestamptz not null default now(),
  lines          jsonb not null,                 -- WorkloadLineInput[]
  result         jsonb not null,                 -- ReportResult (engine output)
  saving_monthly numeric not null default 0      -- denormalised for sorting/qualification
);

create index if not exists reports_created_at_idx
  on public.reports (created_at desc);
create index if not exists reports_saving_monthly_idx
  on public.reports (saving_monthly desc);

-- ---------------------------------------------------------------------
-- leads: email capture (PII — never publicly readable)
-- ---------------------------------------------------------------------
create table if not exists public.leads (
  id          uuid primary key default gen_random_uuid(),
  report_id   text references public.reports (id) on delete set null,
  email       text not null,
  company     text,
  role        text,
  spend_band  text check (spend_band in ('lt_500', '500_5k', '5k_50k', 'gt_50k', 'prefer_not_say')),
  lead_type   text check (lead_type in ('save_report', 'price_drop', 'meterline_call')),
  qualified   boolean not null default false,    -- saving > $1,000/mo, set server-side
  created_at  timestamptz not null default now()
);

create index if not exists leads_created_at_idx
  on public.leads (created_at desc);
create index if not exists leads_qualified_idx
  on public.leads (qualified, created_at desc);
create index if not exists leads_report_id_idx
  on public.leads (report_id);

-- ---------------------------------------------------------------------
-- notify_signups: price-drop alerts (PII — never publicly readable)
-- ---------------------------------------------------------------------
create table if not exists public.notify_signups (
  id          uuid primary key default gen_random_uuid(),
  report_id   text references public.reports (id) on delete set null,
  email       text not null,
  model_ids   jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists notify_signups_created_at_idx
  on public.notify_signups (created_at desc);

-- ---------------------------------------------------------------------
-- events: first-party analytics (closed event-name enum in app code)
-- ---------------------------------------------------------------------
create table if not exists public.events (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  props       jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists events_name_created_at_idx
  on public.events (name, created_at desc);

-- ---------------------------------------------------------------------
-- spend_ledger: durable daily LLM spend accounting.
-- Enforcement (atomic reserve/settle) runs in Upstash Redis or memory
-- (src/lib/server/spend-ledger.ts); this table is the durable record
-- if/when accounting is mirrored here.
-- ---------------------------------------------------------------------
create table if not exists public.spend_ledger (
  day        date primary key,
  spent_usd  numeric not null default 0 check (spent_usd >= 0),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.reports        enable row level security;
alter table public.leads          enable row level security;
alter table public.notify_signups enable row level security;
alter table public.events         enable row level security;
alter table public.spend_ledger   enable row level security;

-- Public read for shared report links. No INSERT/UPDATE/DELETE policy:
-- writes happen only via the service role from API routes.
drop policy if exists "reports are publicly readable" on public.reports;
create policy "reports are publicly readable"
  on public.reports
  for select
  to anon, authenticated
  using (true);

-- Intentionally NO policies on leads, notify_signups, events,
-- spend_ledger: RLS with no policy denies anon/authenticated entirely;
-- the service role bypasses RLS for server-side writes.
