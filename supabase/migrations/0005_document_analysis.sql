-- Milestone 3: AI analysis results.
-- The browser encrypts Claude's result (title, category, summary, fields, tags,
-- full text) with the vault key before saving, so this column holds ciphertext only.
-- Existing RLS policies and grants on public.documents already cover it.

alter table public.documents
  add column if not exists analysis_enc text;
