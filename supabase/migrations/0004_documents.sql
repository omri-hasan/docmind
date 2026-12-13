-- Milestone 2: documents and encrypted file storage.
-- Run once in Supabase → SQL Editor.
--
-- Files are encrypted in the browser before upload; the bucket only ever
-- holds ciphertext (application/octet-stream). The file name, type and title
-- are encrypted too, inside `meta_enc`. What stays readable to the database
-- owner: ids, dates, status and the encrypted size.

create table public.documents (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  status text not null default 'uploaded'
    check (status in ('uploaded', 'processing', 'needs_review', 'ready', 'failed')),
  file_path text not null,
  file_size integer not null check (file_size > 0),
  meta_enc text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- The file must live in the owner's own folder: "<user_id>/<document_id>".
  constraint documents_file_path_is_own check (file_path = user_id::text || '/' || id::text)
);

create index documents_user_created_idx on public.documents (user_id, created_at desc);

alter table public.documents enable row level security;

create policy "documents: read own"
  on public.documents for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "documents: create own"
  on public.documents for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "documents: update own"
  on public.documents for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "documents: delete own"
  on public.documents for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.documents to authenticated;
revoke all on public.documents from anon;

-- ── storage ────────────────────────────────────────────────────────────────

-- Private bucket: no public URLs. 25 MB covers a 20 MB file plus encryption overhead.
-- Only ciphertext is accepted.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 26214400, array['application/octet-stream'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Each user can only touch files inside their own folder "<user_id>/…".
create policy "documents bucket: read own"
  on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "documents bucket: upload own"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "documents bucket: delete own"
  on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
