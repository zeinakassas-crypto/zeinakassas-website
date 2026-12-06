-- Keep-alive heartbeat for the free plan.
-- The GitHub Actions workflow (.github/workflows/supabase-keepalive.yml) calls
-- public.keepalive() every day. Each call writes one row, so the project sees
-- real database writes and is less likely to be paused for inactivity.
-- The table holds a single row and nothing private; visitors can only call the
-- function, never read or edit the table directly.

create table if not exists public.keepalive (
  id smallint primary key default 1 check (id = 1),
  pinged_at timestamptz not null default now(),
  ping_count bigint not null default 0
);

alter table public.keepalive enable row level security;
revoke all on public.keepalive from anon, authenticated;

create or replace function public.keepalive()
returns timestamptz
language sql
security definer
set search_path = public
as $$
  insert into public.keepalive (id, pinged_at, ping_count)
  values (1, now(), 1)
  on conflict (id) do update
    set pinged_at = now(), ping_count = public.keepalive.ping_count + 1
  returning pinged_at;
$$;

revoke all on function public.keepalive() from public;
grant execute on function public.keepalive() to anon, authenticated;
