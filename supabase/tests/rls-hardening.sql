\set ON_ERROR_STOP on

-- Ejecutar únicamente en una base PostgreSQL local vacía y descartable.
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create schema storage;
create function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
$$;
grant usage on schema auth, storage to anon, authenticated, service_role;
create table storage.buckets (
  id text primary key, name text, public boolean, file_size_limit integer, allowed_mime_types text[]
);
create table storage.objects (bucket_id text, name text);
alter table storage.objects enable row level security;
grant all on storage.objects to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

\ir ../schema.sql

-- Simula políticas permisivas preexistentes (p. ej., para otro bucket).
create policy test_legacy_storage on storage.objects for all using (true) with check (true);
create policy test_legacy_reports on public.reports for select to anon using (true);
update storage.buckets set public = true where id = 'reports';

\ir ../migrations/202612210001_rls_hardening.sql
\ir ../migrations/202612210001_rls_hardening.sql

insert into storage.objects values ('reports', 'example.jpg'), ('other', 'example.jpg');
insert into public.admin_users (email, role) values ('fixture@example.test', 'superadmin');

set role service_role;
insert into public.reports (
  id, user_type, register_number, incident_type, latitude, longitude,
  photo_path, photo_mime_type, photo_size_bytes, faculty_code
) values (
  '00000000-0000-4000-8000-000000000001', 'student', '000000001', 'waste', -17.7, -63.1,
  'example.jpg', 'image/jpeg', 1, 'FICCT'
);
do $$
declare
  old_revision bigint;
begin
  select revision into strict old_revision from public.reports;
  if not exists (select 1 from public.reports where ticket_code is not null and status = 'pending')
     or (public.admin_report_stats('FICCT')->>'total')::integer <> 1
     or (select count(*) from storage.objects where bucket_id = 'reports') <> 1
  then raise exception 'Service-role intake, stats or evidence failed'; end if;

  begin
    update public.reports set status = 'resolved', resolution_note = E' \t';
    raise exception 'Blank closing note was accepted';
  exception when check_violation then null;
  end;

  update public.reports set faculty_code = 'FCET';
  update public.reports set status = 'resolved', resolution_note = 'Fixture'
    where revision = old_revision;
  if found then raise exception 'Stale revision changed a reclassified ticket'; end if;

  update public.reports set status = 'resolved', resolution_note = 'Fixture'
    where revision = old_revision + 1;
  if not found or not exists (select 1 from public.reports where resolved_at is not null)
  then raise exception 'Valid closure did not record resolved_at'; end if;
end
$$;
reset role;

do $$
begin
  if not exists (select 1 from storage.buckets where id = 'reports' and not public)
  then raise exception 'Reports bucket is not private'; end if;
end
$$;

set role anon;
do $$
begin
  if exists (select id from public.reports)
     or has_column_privilege('public.reports', 'register_number', 'SELECT')
     or has_table_privilege('public.reports', 'INSERT')
     or has_function_privilege('public.admin_report_stats(text)', 'EXECUTE')
  then raise exception 'Anonymous access exceeds the empty health probe'; end if;
end
$$;
reset role;

set role authenticated;
set request.jwt.claims = '{"email":"fixture@example.test","user_metadata":{"role":"superadmin"}}';
do $$
begin
  if has_any_column_privilege('public.reports', 'SELECT')
     or has_table_privilege('public.reports', 'INSERT, UPDATE')
     or has_table_privilege('public.admin_users', 'SELECT, INSERT, UPDATE')
     or has_function_privilege('public.current_admin()', 'EXECUTE')
     or has_function_privilege('public.admin_report_stats(text)', 'EXECUTE')
  then raise exception 'Authenticated client can bypass the admin API'; end if;
end
$$;
reset role;

-- Ambos roles quedan fuera del bucket de informes sin alterar otros buckets.
do $$
declare
  client_role text;
begin
  foreach client_role in array array['anon', 'authenticated'] loop
    execute format('set local role %I', client_role);
    if exists (select 1 from storage.objects where bucket_id = 'reports')
       or not exists (select 1 from storage.objects where bucket_id = 'other')
    then raise exception 'Unexpected bucket visibility for %', client_role; end if;
    begin
      insert into storage.objects values ('reports', 'blocked.jpg');
      raise exception 'Evidence insert allowed for %', client_role;
    exception when insufficient_privilege then null;
    end;
    reset role;
  end loop;
end
$$;

\echo RLS hardening: double migration, client isolation, service intake and ticket closure verified.
