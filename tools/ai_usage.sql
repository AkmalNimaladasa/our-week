create table if not exists public.hh_ai_usage (email text not null, day date not null, n int not null default 0, primary key (email, day));
alter table public.hh_ai_usage enable row level security;
revoke all on public.hh_ai_usage from anon, authenticated;
create or replace function public.hh_ai_bump(p_email text, p_day date, p_n int default 1) returns int
language sql security definer set search_path = public as $$
  insert into public.hh_ai_usage(email, day, n) values (p_email, p_day, greatest(p_n, 0))
  on conflict (email, day) do update set n = greatest(public.hh_ai_usage.n + p_n, 0)
  returning n
$$;
revoke all on function public.hh_ai_bump(text, date, int) from public, anon, authenticated;
grant execute on function public.hh_ai_bump(text, date, int) to service_role;
-- one-time sign-up claims
create table if not exists public.hh_claims (email text primary key, at timestamptz not null default now());
alter table public.hh_claims enable row level security;
revoke all on public.hh_claims from anon, authenticated;
