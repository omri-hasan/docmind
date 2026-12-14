-- Admin role: a second user type that manages the system without ever seeing
-- document content. Run once in Supabase → SQL Editor. Safe to run again.
--
-- What an admin can see: counts, dates, sizes, AI usage, email and display
-- name of each account. What an admin can never see: files, titles, fields,
-- summaries, categories, tags, chats or reminders. Those stay encrypted in the
-- user's browser, and none of the functions below return an encrypted column.

-- ── Role and block flag on the profile ─────────────────────────────────────
alter table public.profiles
  add column if not exists role text not null default 'user',
  add column if not exists blocked_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_role_check') then
    alter table public.profiles
      add constraint profiles_role_check check (role in ('user', 'admin'));
  end if;
end $$;

-- Users may change only their display name, never their role or block flag.
revoke update on public.profiles from authenticated;
grant update (display_name) on public.profiles to authenticated;

-- ── Helpers ────────────────────────────────────────────────────────────────
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and blocked_at is null
  );
$$;

create or replace function public.is_blocked()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and blocked_at is not null
  );
$$;

revoke all on function public.is_admin() from public, anon;
revoke all on function public.is_blocked() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_blocked() to authenticated;

-- ── A blocked account cannot add documents or use AI ───────────────────────
drop policy if exists "documents: create own" on public.documents;
create policy "documents: create own"
  on public.documents for insert to authenticated
  with check ((select auth.uid()) = user_id and not (select public.is_blocked()));

drop policy if exists "documents bucket: upload own" on storage.objects;
create policy "documents bucket: upload own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not (select public.is_blocked())
  );

create or replace function public.consume_ai_quota(p_kind text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  per_hour int := case p_kind when 'analyze' then 30 else 60 end;
  per_day int := case p_kind when 'analyze' then 150 else 300 end;
begin
  if uid is null or p_kind not in ('analyze', 'chat') then
    return false;
  end if;
  if exists (select 1 from public.profiles where id = uid and blocked_at is not null) then
    return false;
  end if;

  delete from public.ai_usage
  where user_id = uid and created_at < now() - interval '2 days';

  if (select count(*) from public.ai_usage
      where user_id = uid and kind = p_kind and created_at > now() - interval '1 hour') >= per_hour
     or (select count(*) from public.ai_usage
         where user_id = uid and kind = p_kind and created_at > now() - interval '1 day') >= per_day then
    return false;
  end if;

  insert into public.ai_usage (user_id, kind) values (uid, p_kind);
  return true;
end;
$$;

-- ── Admin-only functions (no content, ever) ────────────────────────────────
create or replace function public.admin_overview()
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  return json_build_object(
    'users_total',      (select count(*) from public.profiles),
    'users_new_7d',     (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'users_blocked',    (select count(*) from public.profiles where blocked_at is not null),
    'vaults_total',     (select count(*) from public.vaults),
    'documents_total',  (select count(*) from public.documents),
    'documents_new_7d', (select count(*) from public.documents where created_at > now() - interval '7 days'),
    'documents_failed', (select count(*) from public.documents where status = 'failed'),
    'storage_bytes',    (select coalesce(sum(file_size), 0) from public.documents),
    'ai_analyze_24h',   (select count(*) from public.ai_usage where kind = 'analyze' and created_at > now() - interval '1 day'),
    'ai_chat_24h',      (select count(*) from public.ai_usage where kind = 'chat' and created_at > now() - interval '1 day'),
    'reminders_total',  (select count(*) from public.reminders)
  );
end;
$$;

create or replace function public.admin_users()
returns table (
  user_id uuid,
  email text,
  display_name text,
  role text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  blocked_at timestamptz,
  documents bigint,
  storage_bytes bigint,
  ai_requests_24h bigint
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
      p.id,
      u.email::text,
      p.display_name,
      p.role,
      p.created_at,
      u.last_sign_in_at,
      p.blocked_at,
      (select count(*) from public.documents d where d.user_id = p.id),
      (select coalesce(sum(d.file_size), 0)::bigint from public.documents d where d.user_id = p.id),
      (select count(*) from public.ai_usage a where a.user_id = p.id and a.created_at > now() - interval '1 day')
    from public.profiles p
    join auth.users u on u.id = p.id
    order by p.created_at desc;
end;
$$;

create or replace function public.admin_set_blocked(p_user uuid, p_blocked boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  if p_user = auth.uid() then
    raise exception 'cannot block yourself' using errcode = '22023';
  end if;
  update public.profiles
  set blocked_at = case when p_blocked then coalesce(blocked_at, now()) else null end
  where id = p_user;
end;
$$;

revoke all on function public.admin_overview() from public, anon;
revoke all on function public.admin_users() from public, anon;
revoke all on function public.admin_set_blocked(uuid, boolean) from public, anon;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_users() to authenticated;
grant execute on function public.admin_set_blocked(uuid, boolean) to authenticated;

-- ── Making someone an admin ────────────────────────────────────────────────
-- There is no button for this on purpose. Run it yourself in the SQL Editor,
-- with the email of the account to promote:
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'name@example.com');
