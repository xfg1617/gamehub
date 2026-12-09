-- =====================================================================================================================
-- GameHub: "Problems" on the owner's stats page (Dec 9 2026, Inna). Run once in Supabase: SQL Editor -> New query ->
-- paste -> Run. Safe to run again. It only ADDS a small table and two functions; nothing existing is changed or deleted.
-- Needs backend/owner-stats.sql to have been run first (it uses site_owners).
--
-- When something breaks on a player's screen (a page error), their browser sends a short note: which game, what kind
-- of device, the error text and how many times it happened. No names, no emails, nothing typed by the player.
-- Only the owner can read them (owner_errors refuses everyone else). Notes older than 30 days are removed.
-- =====================================================================================================================

create table if not exists public.site_errors (
  id     bigserial primary key,
  uid    uuid,
  day    date not null default (now() at time zone 'UTC')::date,
  last   timestamptz not null default now(),
  game   text not null default '',
  device text not null default '',
  msg    text not null,
  n      int  not null default 1
);
create unique index if not exists site_errors_one on public.site_errors (uid, day, game, device, msg);
create index if not exists site_errors_last on public.site_errors (last);
alter table public.site_errors enable row level security;
revoke all on public.site_errors from anon, authenticated;     -- no website access at all (only the two functions)

-- a browser sends what went wrong since its last note: p = [{g: game, d: device, m: message, n: times}, ...]
create or replace function public.report_errors(p jsonb) returns void
language plpgsql volatile security definer set search_path = public as $$
declare it jsonb; me uuid := auth.uid(); today date := (now() at time zone 'UTC')::date; k int := 0;
begin
  if me is null or p is null or jsonb_typeof(p) <> 'array' then return; end if;
  -- at most 40 different problems a day from one browser (a broken page can't fill the table)
  if (select count(*) from public.site_errors where uid = me and day = today) >= 40 then return; end if;
  for it in select * from jsonb_array_elements(p) loop
    k := k + 1; exit when k > 10;
    continue when coalesce(it->>'m', '') = '';
    insert into public.site_errors as e (uid, game, device, msg, n)
      values (me, left(coalesce(it->>'g', ''), 40), left(coalesce(it->>'d', ''), 40), left(it->>'m', 300),
              greatest(1, least(500, coalesce((it->>'n')::int, 1))))
      on conflict (uid, day, game, device, msg) do update set n = least(100000, e.n + excluded.n), last = now();
  end loop;
  if random() < 0.02 then delete from public.site_errors where last < now() - interval '30 days'; end if;
exception when others then return;   -- a bad note is simply dropped
end $$;
revoke all on function public.report_errors(jsonb) from public, anon;
grant execute on function public.report_errors(jsonb) to authenticated;

-- the Problems list for the owner: the last `days` days, worst first (most players affected)
create or replace function public.owner_errors(days int default 7) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not exists (select 1 from public.site_owners where user_id = auth.uid()) then
    raise exception 'This page is private.';
  end if;
  days := greatest(1, least(30, coalesce(days, 7)));
  select jsonb_build_object(
    'total', coalesce((select sum(n) from public.site_errors where last > now() - make_interval(days => days)), 0),
    'players', (select count(distinct uid) from public.site_errors where last > now() - make_interval(days => days)),
    'list', coalesce((select jsonb_agg(x order by (x->>'p')::int desc, (x->>'n')::bigint desc) from (
      select jsonb_build_object('m', msg, 'g', game, 'p', count(distinct uid), 'n', sum(n), 'last', max(last),
               'd', (select jsonb_agg(distinct d2.device) from public.site_errors d2
                      where d2.msg = e.msg and d2.game = e.game and d2.last > now() - make_interval(days => days))) as x
      from public.site_errors e
      where last > now() - make_interval(days => days)
      group by msg, game
      order by count(distinct uid) desc, sum(n) desc
      limit 40) t), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke all on function public.owner_errors(int) from public, anon;
grant execute on function public.owner_errors(int) to authenticated;
