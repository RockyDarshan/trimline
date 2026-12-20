-- Run once in the Neon SQL Editor. Safe to re-run.

-- Per-visitor rate limiting (keys hold a salted hash, never a raw IP).
create table if not exists rate_limits (
  key          text        not null,
  window_start timestamptz not null,
  count        integer     not null default 0,
  primary key (key, window_start)
);
create index if not exists rate_limits_window_idx on rate_limits (window_start);

-- Global daily spend on the LLM key, in micro-USD (1 USD = 1,000,000).
create table if not exists daily_spend (
  day       date   primary key,
  micro_usd bigint not null default 0
);

-- Saved reports. The public page shows models, volumes and savings; no email or company is stored here.
create table if not exists reports (
  id         text        primary key,
  data       jsonb       not null,
  created_at timestamptz not null default now()
);

-- Leads: someone who left an email after seeing a report (saved report, call request or price-drop signup).
create table if not exists leads (
  id         bigserial   primary key,
  email      text        not null,
  company    text,
  role       text,
  spend_band text,
  report_id  text        not null,
  intent     text        not null,
  wants_call boolean     not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists leads_email_report_intent on leads (email, report_id, intent);
