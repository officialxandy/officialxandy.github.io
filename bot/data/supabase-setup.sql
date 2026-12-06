-- Run once in Supabase → SQL Editor.
-- Simple key/value table: the bot stores users, orders, stats as JSON documents.
create table if not exists public.kv (
  key   text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- Keep updated_at fresh on upsert.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists kv_touch on public.kv;
create trigger kv_touch before update on public.kv
for each row execute function public.touch_updated_at();

-- The service-role key bypasses RLS, but lock the table down anyway so the
-- anon/public key can never read orders or user data.
alter table public.kv enable row level security;
revoke all on public.kv from anon, authenticated;
