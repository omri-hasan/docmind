-- Security check: run in the Supabase SQL Editor any time. Read-only.
-- Every row in the result is a problem. An empty result ("Success. No rows
-- returned") means all is well.

-- 1. A table in the public schema without Row Level Security.
select 'RLS is off' as problem, c.relname as object
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity

union all

-- 2. A table that signed-out visitors (anon) have any privilege on.
select 'anon has ' || privilege_type, table_name
from information_schema.role_table_grants
where table_schema = 'public' and grantee = 'anon'

union all

-- 3. A user table with RLS on but no policy for signed-in users
--    (ai_usage is meant to have none: only a function writes to it).
select 'no policies', c.relname
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and c.relname <> 'ai_usage'
  and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)

union all

-- 3b. The audit log must be read-only for signed-in users.
select 'audit log is writable: ' || privilege_type, table_name
from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'audit_log' and grantee = 'authenticated'

union all

-- 4. The documents bucket must be private.
select 'bucket is public', id
from storage.buckets
where id = 'documents' and public

union all

-- 5. A table without a user_id (or id) column tying rows to a user.
select 'no owner column', c.relname
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
  and not exists (
    select 1 from information_schema.columns col
    where col.table_schema = 'public' and col.table_name = c.relname
      and col.column_name in ('user_id', 'id')
  );
