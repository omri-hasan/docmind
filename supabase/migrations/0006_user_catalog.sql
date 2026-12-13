-- Milestone 4: the user's categories and tags.
-- One row per user. catalog_enc is the whole list of category and tag names,
-- encrypted in the browser with the vault key. Which category and tags a
-- document has is stored inside that document's encrypted metadata, so the
-- database cannot tell which documents share a category or tag.

create table if not exists public.user_catalog (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  catalog_enc text not null,
  updated_at timestamptz not null default now()
);

alter table public.user_catalog enable row level security;

create policy "catalog: read own"
  on public.user_catalog for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "catalog: insert own"
  on public.user_catalog for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "catalog: update own"
  on public.user_catalog for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.user_catalog to authenticated;
revoke all on public.user_catalog from anon;
