-- Milestone 9: account deletion and AI usage limits.

-- ── Delete my account ──────────────────────────────────────────────────────
-- Deletes the signed-in user. Every table references auth.users with
-- "on delete cascade", so profile, vault, documents, catalog, chat and
-- reminders go with it. The app removes the user's (encrypted) files from
-- Storage first, because Storage files can only be deleted through its API.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ── AI usage limits ────────────────────────────────────────────────────────
-- One row per AI request: who, what kind, when. No content. Old rows are
-- removed as new ones are added. Users cannot read or write this table
-- directly; only consume_ai_quota() does.
create table if not exists public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('analyze', 'chat')),
  created_at timestamptz not null default now()
);

create index if not exists ai_usage_user_idx on public.ai_usage (user_id, kind, created_at);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

-- Returns true and records the request if the user is under the limits.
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

revoke all on function public.consume_ai_quota(text) from public, anon;
grant execute on function public.consume_ai_quota(text) to authenticated;
