-- Milestone 6 and 7: chat history.
-- Each message (question or answer, with its citations) is encrypted in the
-- browser with the vault key; content_enc is ciphertext only.
-- document_id is set for a chat about one document (milestone 6) and null for
-- questions across all documents (milestone 7). Deleting a document deletes its chat.

create table if not exists public.chat_messages (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  document_id uuid references public.documents (id) on delete cascade,
  content_enc text not null,
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_thread_idx
  on public.chat_messages (user_id, document_id, created_at);

alter table public.chat_messages enable row level security;

create policy "chat: read own"
  on public.chat_messages for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "chat: insert own"
  on public.chat_messages for insert to authenticated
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

create policy "chat: delete own"
  on public.chat_messages for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, delete on public.chat_messages to authenticated;
revoke all on public.chat_messages from anon;
