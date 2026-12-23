-- Audit log: a record of sensitive actions (who, what, when), never content.
-- Run once in Supabase → SQL Editor. Safe to run again.
-- To undo: supabase/undo/0011_audit_log_undo.sql
--
-- Rows are written by database triggers, so an action is recorded even when it
-- does not come through the app. Nobody can add, change or delete rows through
-- the API. (The project owner can still do it from the Supabase dashboard.)

begin;

-- user_id   the account the row is about. Null only for "account_deleted",
--           which is kept without anything that identifies the person.
-- actor_id  who did it. Null when done from the Supabase dashboard.
-- target_id the id of the deleted document, if any. An id only, never a name.
create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null check (action in (
    'account_suspended', 'account_restored', 'account_deleted',
    'vault_passphrase_changed', 'document_deleted'
  )),
  target_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_user_idx on public.audit_log (user_id, created_at desc);
create index if not exists audit_log_actor_idx on public.audit_log (actor_id);

alter table public.audit_log enable row level security;

-- Users can read their own rows, without actor_id (which admin did it).
revoke all on public.audit_log from anon, authenticated;
grant select (id, user_id, action, target_id, created_at) on public.audit_log to authenticated;

drop policy if exists "audit_log: read own" on public.audit_log;
create policy "audit_log: read own"
  on public.audit_log for select to authenticated
  using ((select auth.uid()) = user_id);

-- ── Triggers ───────────────────────────────────────────────────────────────
create or replace function public.audit_profile_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    -- A profile is only removed together with its account.
    insert into public.audit_log (action) values ('account_deleted');
  else
    insert into public.audit_log (user_id, actor_id, action)
    values (
      new.id,
      auth.uid(),
      case when new.blocked_at is null then 'account_restored' else 'account_suspended' end
    );
  end if;
  return null;
end;
$$;

create or replace function public.audit_vault_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_log (user_id, actor_id, action)
  values (new.user_id, auth.uid(), 'vault_passphrase_changed');
  return null;
end;
$$;

create or replace function public.audit_document_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- When a whole account is deleted its documents go with it. The user no
  -- longer exists at that point, so there is nothing to record per document.
  if exists (select 1 from auth.users where id = old.user_id) then
    insert into public.audit_log (user_id, actor_id, action, target_id)
    values (old.user_id, auth.uid(), 'document_deleted', old.id);
  end if;
  return null;
end;
$$;

revoke all on function public.audit_profile_change() from public, anon, authenticated;
revoke all on function public.audit_vault_change() from public, anon, authenticated;
revoke all on function public.audit_document_delete() from public, anon, authenticated;

drop trigger if exists audit_profile_blocked on public.profiles;
create trigger audit_profile_blocked
  after update on public.profiles
  for each row
  when ((old.blocked_at is null) is distinct from (new.blocked_at is null))
  execute function public.audit_profile_change();

drop trigger if exists audit_profile_deleted on public.profiles;
create trigger audit_profile_deleted
  after delete on public.profiles
  for each row execute function public.audit_profile_change();

drop trigger if exists audit_vault_passphrase on public.vaults;
create trigger audit_vault_passphrase
  after update on public.vaults
  for each row
  when (old.wrapped_key is distinct from new.wrapped_key)
  execute function public.audit_vault_change();

drop trigger if exists audit_document_deleted on public.documents;
create trigger audit_document_deleted
  after delete on public.documents
  for each row execute function public.audit_document_delete();

-- ── What the admin screen shows ────────────────────────────────────────────
-- Suspensions and account deletions only. What users do with their own
-- documents and vault is not shown to admins.
create or replace function public.admin_audit_log()
returns table (
  id bigint,
  action text,
  created_at timestamptz,
  actor_name text,
  account_name text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  return query
    select
      l.id,
      l.action,
      l.created_at,
      coalesce(nullif(ap.display_name, ''), au.email::text),
      coalesce(nullif(tp.display_name, ''), tu.email::text)
    from public.audit_log l
    left join public.profiles ap on ap.id = l.actor_id
    left join auth.users au on au.id = l.actor_id
    left join public.profiles tp on tp.id = l.user_id
    left join auth.users tu on tu.id = l.user_id
    where l.action in ('account_suspended', 'account_restored', 'account_deleted')
    order by l.created_at desc, l.id desc
    limit 50;
end;
$$;

revoke all on function public.admin_audit_log() from public, anon;
grant execute on function public.admin_audit_log() to authenticated;

commit;
