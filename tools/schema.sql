create table if not exists public.hh_docs (
  key text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by text
);
alter table public.hh_docs enable row level security;
create or replace function public.hh_member() returns boolean language sql stable as $$
  select coalesce(lower(auth.jwt()->>'email') in ('akmal.yasaz@gmail.com','jumanakareemjk@gmail.com'), false)
$$;
drop policy if exists hh_rw on public.hh_docs;
create policy hh_rw on public.hh_docs for all to authenticated using (public.hh_member()) with check (public.hh_member());
revoke all on public.hh_docs from anon;
grant select, insert, update on public.hh_docs to authenticated;
insert into public.hh_docs(key) values ('shared'),('jumana'),('akmal') on conflict do nothing;
