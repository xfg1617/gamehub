-- =====================================================================================================================
-- GameHub: guests can send chat messages (Dec 10 2026, Inna). Friend requests and private messages still need an account.
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.
-- The swear filter, the 5-messages-in-10-seconds limit and reporting still apply to everyone.
-- =====================================================================================================================
drop policy if exists "accounts only: send chat" on public.messages;
