-- Milestone 8: reminders.
-- One row per notification day. Rows created together (e.g. 30 and 7 days
-- before the same expiry date) share a group_id.
-- Readable by the database owner: only remind_on (the day to notify) and done_at,
-- so the app can count due reminders without the vault key. What the reminder is
-- about (field name, due date, note) is in content_enc, encrypted in the browser.

create table if not exists public.reminders (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  document_id uuid references public.documents (id) on delete cascade,
  group_id uuid not null,
  remind_on date not null,
  done_at timestamptz,
  content_enc text not null,
  created_at timestamptz not null default now()
);

create index if not exists reminders_due_idx on public.reminders (user_id, remind_on) where done_at is null;
create index if not exists reminders_document_idx on public.reminders (document_id);

alter table public.reminders enable row level security;

create policy "reminders: read own"
  on public.reminders for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "reminders: insert own"
  on public.reminders for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and (
      document_id is null
      or exists (
        select 1 from public.documents d
        where d.id = document_id and d.user_id = (select auth.uid())
      )
    )
  );

create policy "reminders: update own"
  on public.reminders for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "reminders: delete own"
  on public.reminders for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, delete on public.reminders to authenticated;
-- Only marking as done may change after creation.
grant update (done_at) on public.reminders to authenticated;
revoke all on public.reminders from anon;
