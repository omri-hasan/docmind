-- Undo 0011_audit_log.sql. Removes the audit log AND everything recorded in it.
-- Documents, vaults and accounts are not touched.

begin;

drop trigger if exists audit_profile_blocked on public.profiles;
drop trigger if exists audit_profile_deleted on public.profiles;
drop trigger if exists audit_vault_passphrase on public.vaults;
drop trigger if exists audit_document_deleted on public.documents;

drop function if exists public.audit_profile_change();
drop function if exists public.audit_vault_change();
drop function if exists public.audit_document_delete();
drop function if exists public.admin_audit_log();

drop table if exists public.audit_log;

commit;
