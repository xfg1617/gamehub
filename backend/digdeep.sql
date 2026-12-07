-- =====================================================================================================================
-- GameHub: Dig Deep answer counts (Dec 2026). Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to run again. Until this is run, Dig Deep still works: it uses its built-in starting shares.
--
--   dig_counts(p_lang, p_ids)   how many players gave each answer to these prompts (and how many answered at all)
--   dig_submit(p_day, p_lang, p_ans)
--                               adds one player's answers: p_ans = [[prompt id, answer], ...] (answer '' = no answer).
--                               p_day > 0 = today's daily dig: counted once per player per day per language.
--                               p_day = 0 = a practice game or a room: at most one call every 30 seconds.
-- Only answers that are on the game's own list are sent (the game checks them first), at most 10 per call.
-- =====================================================================================================================

create table if not exists public.dig_answers (
  lang text not null,
  pid  text not null,
  ans  text not null,
  n    int  not null default 0,
  primary key (lang, pid, ans)
);
create table if not exists public.dig_totals (
  lang  text not null,
  pid   text not null,
  total int  not null default 0,
  primary key (lang, pid)
);
create table if not exists public.dig_done (
  user_id uuid not null,
  lang    text not null,
  day     int  not null,
  at      timestamptz not null default now(),
  primary key (user_id, lang, day)
);
alter table public.dig_answers enable row level security;
alter table public.dig_totals  enable row level security;
alter table public.dig_done    enable row level security;
revoke all on public.dig_answers from anon, authenticated;   -- only through the functions below
revoke all on public.dig_totals  from anon, authenticated;
revoke all on public.dig_done    from anon, authenticated;

create or replace function public.dig_counts(p_lang text, p_ids text[]) returns table (pid text, ans text, n int, total int)
language sql stable security definer set search_path = public as $$
  select a.pid, a.ans, a.n, t.total
  from public.dig_answers a join public.dig_totals t on t.lang = a.lang and t.pid = a.pid
  where a.lang = p_lang and a.pid = any (p_ids[1:20]);
$$;

create or replace function public.dig_submit(p_day int, p_lang text, p_ans jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare e jsonb; i int := 0; p text; a text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_lang not in ('en', 'vi') or jsonb_typeof(p_ans) <> 'array' then return false; end if;
  if coalesce(p_day, 0) > 0 then
    insert into public.dig_done (user_id, lang, day) values (auth.uid(), p_lang, p_day) on conflict do nothing;
    if not found then return false; end if;
  else
    if exists (select 1 from public.dig_done where user_id = auth.uid() and lang = p_lang and day = 0 and at > now() - interval '30 seconds') then return false; end if;
    insert into public.dig_done (user_id, lang, day, at) values (auth.uid(), p_lang, 0, now())
      on conflict (user_id, lang, day) do update set at = now();
  end if;
  for e in select * from jsonb_array_elements(p_ans) loop
    i := i + 1; exit when i > 10;
    p := left(coalesce(e ->> 0, ''), 8); a := left(lower(coalesce(e ->> 1, '')), 40);
    continue when p !~ '^[ev][0-9]{2,3}$';
    insert into public.dig_totals (lang, pid, total) values (p_lang, p, 1)
      on conflict (lang, pid) do update set total = public.dig_totals.total + 1;
    if a <> '' then
      insert into public.dig_answers (lang, pid, ans, n) values (p_lang, p, a, 1)
        on conflict (lang, pid, ans) do update set n = public.dig_answers.n + 1;
    end if;
  end loop;
  return true;
end $$;

revoke all on function public.dig_counts(text, text[]) from public, anon;
revoke all on function public.dig_submit(int, text, jsonb) from public, anon;
grant execute on function public.dig_counts(text, text[]) to authenticated;
grant execute on function public.dig_submit(int, text, jsonb) to authenticated;
