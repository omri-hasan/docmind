-- Milestone 1.5: the vault.
-- Run once in Supabase → SQL Editor.
--
-- Each user has one random encryption key (the "vault key"), created in the
-- browser. The server never sees it. This table stores only two locked copies
-- of it: one locked with the user's vault passphrase and one locked with the
-- recovery key. Without one of those secrets the stored values are useless,
-- including to the database owner.

create table public.vaults (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  version smallint not null default 1,

  -- Passphrase copy: key derived with PBKDF2-SHA256, vault key wrapped with AES-GCM.
  kdf_iterations integer not null check (kdf_iterations >= 100000),
  kdf_salt text not null,
  wrapped_key text not null,
  wrapped_key_iv text not null,

  -- Recovery copy: key derived from the recovery key with HKDF-SHA256.
  recovery_salt text not null,
  recovery_wrapped_key text not null,
  recovery_wrapped_key_iv text not null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.vaults enable row level security;

create policy "vaults: read own"
  on public.vaults for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "vaults: create own"
  on public.vaults for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "vaults: update own"
  on public.vaults for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- No delete policy: the vault is removed together with the account.
