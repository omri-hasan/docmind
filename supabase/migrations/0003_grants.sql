-- Fix: give signed-in users table access through the Data API.
-- Run once in Supabase → SQL Editor. Safe to run more than once.
--
-- Newer Supabase projects do not expose tables created in SQL to the API
-- automatically. GRANT opens the door to the table; Row Level Security
-- (already on) still limits every user to their own rows. Signed-out
-- visitors (the "anon" role) get no access at all.

grant usage on schema public to authenticated;

grant select, update on public.profiles to authenticated;
grant select, insert, update on public.vaults to authenticated;

revoke all on public.profiles from anon;
revoke all on public.vaults from anon;
