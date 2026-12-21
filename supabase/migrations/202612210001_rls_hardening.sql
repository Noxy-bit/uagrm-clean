begin;

alter table public.reports enable row level security;
alter table public.admin_users enable row level security;
alter table public.faculties enable row level security;

-- Los datos privados se consultan mediante la API, que verifica la sesión
-- actual y el alcance. Un JWT antiguo no debe habilitar una lectura directa.
drop policy if exists reports_admin_select on public.reports;
drop policy if exists admin_users_self_select on public.admin_users;

revoke all privileges on public.reports, public.admin_users, public.faculties
  from public, anon, authenticated;
grant select (id) on public.reports to anon;
grant select on public.faculties to authenticated;
grant select, insert, update, delete on public.reports, public.admin_users, public.faculties
  to service_role;

-- El sondeo /api/health recibe un conjunto vacío, aun si se agrega otra
-- política permisiva de lectura.
drop policy if exists reports_anon_health_only on public.reports;
create policy reports_anon_health_only on public.reports
  as restrictive for select to anon using (false);

revoke execute on function public.current_admin() from public, anon, authenticated;
revoke execute on function public.admin_report_stats(text) from public, anon, authenticated;
grant execute on function public.admin_report_stats(text) to service_role;

-- Si SUPABASE_REPORTS_TABLE usa otra tabla, complete estos pasos después de
-- esta migración, sustituyendo el identificador (véase PR_CHECKLIST.md):
-- alter table public.mi_tabla_reportes add column if not exists revision bigint not null default 0;
-- drop trigger if exists reports_increment_revision on public.mi_tabla_reportes;
-- create trigger reports_increment_revision before update on public.mi_tabla_reportes
--   for each row execute function public.reports_increment_revision();
alter table public.reports add column if not exists revision bigint not null default 0;

create or replace function public.reports_increment_revision()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.revision := old.revision + 1;
  return new;
end
$$;

drop trigger if exists reports_increment_revision on public.reports;
create trigger reports_increment_revision before update on public.reports
  for each row execute function public.reports_increment_revision();

update storage.buckets set public = false where id = 'reports';

drop policy if exists reports_storage_no_client_access on storage.objects;
create policy reports_storage_no_client_access on storage.objects
  as restrictive for all to anon, authenticated
  using (bucket_id <> 'reports')
  with check (bucket_id <> 'reports');

-- No se reescriben notas históricas. La restricción sí rige nuevas
-- inserciones y actualizaciones.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.reports'::regclass
      and conname = 'reports_closed_note_required'
  ) then
    alter table public.reports add constraint reports_closed_note_required
      check (status not in ('resolved', 'rejected')
        or coalesce(resolution_note, '') ~ '[^[:space:]]') not valid;
  end if;
end
$$;

commit;
