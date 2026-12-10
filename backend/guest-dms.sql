-- =====================================================================================================================
-- GameHub: private messages with guests (Dec 10 2026, Inna)
-- Guests (players without an account) can't add friends, but they can send private messages, and anyone can message
-- a guest. Two players with accounts still need to be friends to message each other.
-- The usual limits stay: 6 messages per 10 seconds, swear filter, emails / phone numbers hidden.
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.
-- =====================================================================================================================

-- true when that player is a guest (no email or Google account yet)
create or replace function public.is_guest_id(p uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from auth.users u where u.id = p and (coalesce(u.is_anonymous, false) or u.email is null));
$$;
grant execute on function public.is_guest_id(uuid) to authenticated;

-- the old "accounts only" rule for private messages goes
drop policy if exists "accounts only: message" on public.dms;

-- friends, or a conversation where one of the two is a guest
drop policy if exists "message my friends" on public.dms;
create policy "message my friends" on public.dms for insert with check (
  auth.uid() = from_id and from_id <> to_id
  and (public.are_friends(from_id, to_id) or public.is_guest_id(from_id) or public.is_guest_id(to_id))
);
