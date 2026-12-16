-- Web Push subscriptions, a server-side mirror of the reminder schedule, and a per-day delivery log.
-- All tables are accessed only by server routes using the secret key, so RLS is enabled with no
-- public policies: anon/publishable keys cannot read or write them.

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  device_label text,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reminder_state (
  id text primary key default 'main',
  alerts jsonb not null default '[]'::jsonb,
  completions jsonb not null default '{}'::jsonb,
  alert_status jsonb not null default '{}'::jsonb,
  suppliers jsonb not null default '[]'::jsonb,
  manager_phone text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.reminder_log (
  alert_id text not null,
  day date not null,
  push_count integer not null default 0,
  whatsapp_sent boolean not null default false,
  snoozed_until timestamptz,
  last_triggered_at timestamptz,
  primary key (alert_id, day)
);

alter table public.push_subscriptions enable row level security;
alter table public.reminder_state enable row level security;
alter table public.reminder_log enable row level security;

grant usage on schema public to service_role;
grant all privileges on table public.push_subscriptions, public.reminder_state, public.reminder_log to service_role;
grant usage, select on all sequences in schema public to service_role;
