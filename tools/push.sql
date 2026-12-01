create table if not exists public.hh_push (endpoint text primary key, email text not null, sub jsonb not null, at timestamptz not null default now());
alter table public.hh_push enable row level security;
revoke all on public.hh_push from anon, authenticated;
create table if not exists public.hh_push_log (key text primary key, at timestamptz not null default now());
alter table public.hh_push_log enable row level security;
revoke all on public.hh_push_log from anon, authenticated;
create extension if not exists pg_cron;
create extension if not exists pg_net;
