-- supabase/schema.sql
-- Fase 1 — Persistencia en Supabase.
-- Fase 2 — Panel de administración, tickets legibles y zonificación UAGRM.
--
-- Contrato exacto que esperan:
--   * src/app/api/reports/route.ts
--   * src/app/api/health/route.ts
--   * src/app/api/admin/**            (Fase 2)
--   * src/modules/report/lib/{catalogs,validators,compressImage}.ts
--   * src/modules/admin/lib/**        (Fase 2)
--
-- Idempotente: se puede ejecutar completo varias veces en el SQL Editor de
-- Supabase sin duplicar objetos ni fallar por objetos existentes.

-- ---------------------------------------------------------------------------
-- 1. Tabla public.reports
-- ---------------------------------------------------------------------------

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_type text not null
    constraint reports_user_type_check
    check (user_type in ('student', 'teacher', 'admin')),
  register_number text not null
    constraint reports_register_number_check
    check (register_number ~ '^[0-9]{9}$'),
  incident_type text not null
    constraint reports_incident_type_check
    check (incident_type in ('waste', 'bathroom', 'lighting', 'furniture', 'electrical', 'other')),
  description text
    constraint reports_description_length_check
    check (description is null or char_length(description) <= 500),
  latitude double precision not null
    constraint reports_latitude_check
    check (latitude >= -90 and latitude <= 90),
  longitude double precision not null
    constraint reports_longitude_check
    check (longitude >= -180 and longitude <= 180),
  photo_path text not null
    constraint reports_photo_path_check
    check (char_length(btrim(photo_path)) > 0),
  photo_mime_type text not null
    constraint reports_photo_mime_type_check
    check (photo_mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  photo_size_bytes integer not null
    constraint reports_photo_size_bytes_check
    check (photo_size_bytes > 0 and photo_size_bytes <= 2097152),
  status text not null default 'pending'
    constraint reports_status_check
    check (status in ('pending', 'in_review', 'needs_triage', 'resolved', 'rejected')),
  created_at timestamptz not null default now()
);

-- Useful indexes for the intake path, the dashboard and Fase 2 lookups.
create unique index if not exists reports_photo_path_key
  on public.reports (photo_path);
create index if not exists reports_created_at_idx
  on public.reports (created_at desc);
create index if not exists reports_status_created_at_idx
  on public.reports (status, created_at desc);
create index if not exists reports_incident_type_idx
  on public.reports (incident_type);
create index if not exists reports_register_number_idx
  on public.reports (register_number);

-- ---------------------------------------------------------------------------
-- 2. Row Level Security on public.reports
-- ---------------------------------------------------------------------------
-- The Route Handler uses the service_role key, which bypasses RLS.
-- No policies are created for anon or authenticated: RLS denies every public
-- read and write until Fase 2 introduces role-scoped policies. An anon SELECT
-- still gets HTTP 200 with an empty array, which is what /api/health expects.

alter table public.reports enable row level security;

drop policy if exists reports_service_role_all on public.reports;
create policy reports_service_role_all
  on public.reports
  for all
  to service_role
  using (true)
  with check (true);

-- ---------------------------------------------------------------------------
-- 3. Private Storage bucket "reports"
-- ---------------------------------------------------------------------------
-- 2 MiB matches MAX_UPLOAD_BYTES in compressImage.ts.
-- MIME list matches the formats the client and the Route Handler produce.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'reports',
  'reports',
  false,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Supabase enables RLS on storage.objects by default. Without policies for
-- anon/authenticated the bucket is unreachable publicly. service_role bypasses
-- RLS; this explicit policy documents that only service_role may use it.

drop policy if exists reports_storage_service_role_all on storage.objects;
create policy reports_storage_service_role_all
  on storage.objects
  for all
  to service_role
  using (bucket_id = 'reports')
  with check (bucket_id = 'reports');

-- ===========================================================================
-- FASE 2 — Panel de administración, tickets legibles y zonificación UAGRM
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- 4. Catálogo de facultades (public.faculties)
-- ---------------------------------------------------------------------------
-- Fuente de verdad de los códigos que usan reports.faculty_code y
-- admin_users.faculty_scope. Mantener la lista en la base y no en el código
-- permite corregirla sin desplegar.

create table if not exists public.faculties (
  code text primary key
    constraint faculties_code_check
    check (code ~ '^[A-Z]{2,12}$'),
  name text not null
    constraint faculties_name_check
    check (char_length(btrim(name)) between 3 and 120),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- SEED PROVISIONAL. AUDITORIA.md (Fase 3) exige verificar esta lista contra el
-- directorio institucional vigente antes de producción. `on conflict do
-- nothing` respeta cualquier corrección hecha en la base.
insert into public.faculties (code, name) values
  ('FCET',  'Facultad de Ciencias Exactas y Tecnología'),
  ('FICCT', 'Facultad de Ingeniería en Ciencias de la Computación y Telecomunicaciones'),
  ('FCEAF', 'Facultad de Ciencias Económicas, Administrativas y Financieras'),
  ('FCJPS', 'Facultad de Ciencias Jurídicas, Políticas y Sociales'),
  ('FCM',   'Facultad de Ciencias Médicas'),
  ('FCS',   'Facultad de Ciencias de la Salud'),
  ('FCA',   'Facultad de Ciencias Agrícolas'),
  ('FMVZ',  'Facultad de Medicina Veterinaria y Zootecnia'),
  ('FCN',   'Facultad de Ciencias Naturales'),
  ('FCH',   'Facultad de Ciencias Humanas'),
  ('FAU',   'Facultad de Arquitectura y Urbanismo'),
  ('FCHDA', 'Facultad de Ciencias del Hábitat, Diseño y Arte'),
  ('FIN',   'Facultad Integral del Norte'),
  ('FICH',  'Facultad Integral del Chaco'),
  ('FIC',   'Facultad Integral de la Chiquitania'),
  ('FIV',   'Facultad Integral de los Valles'),
  ('FP',    'Facultad Politécnica')
on conflict (code) do nothing;

-- ---------------------------------------------------------------------------
-- 5. Columnas nuevas de public.reports
-- ---------------------------------------------------------------------------
-- Todas opcionales: la Fase 1 sigue insertando exactamente las mismas columnas
-- y el trigger de ticket_code las completa sin tocar el Route Handler.

alter table public.reports
  add column if not exists ticket_code text;

alter table public.reports
  add column if not exists campus_zone text;

alter table public.reports
  add column if not exists faculty_code text;

alter table public.reports
  add column if not exists resolution_note text;

alter table public.reports
  add column if not exists resolved_at timestamptz;

-- Constraints (idempotentes: se crean o actualizan sin romper bases existentes).

do $$
begin
  alter table public.reports
    drop constraint if exists reports_incident_type_check;
  alter table public.reports
    add constraint reports_incident_type_check
    check (incident_type in ('waste', 'bathroom', 'lighting', 'furniture', 'electrical', 'other'));

  if not exists (
    select 1 from pg_constraint
    where conname = 'reports_ticket_code_format_check'
      and conrelid = 'public.reports'::regclass
  ) then
    alter table public.reports
      add constraint reports_ticket_code_format_check
      check (ticket_code is null or ticket_code ~ '^UAGRM-[2-9A-HJ-NP-TV-Z]{4}$');
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'reports_campus_zone_check'
      and conrelid = 'public.reports'::regclass
  ) then
    alter table public.reports
      add constraint reports_campus_zone_check
      check (campus_zone is null or char_length(btrim(campus_zone)) between 1 and 80);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'reports_resolution_note_check'
      and conrelid = 'public.reports'::regclass
  ) then
    alter table public.reports
      add constraint reports_resolution_note_check
      check (resolution_note is null or char_length(resolution_note) <= 1000);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'reports_resolved_at_check'
      and conrelid = 'public.reports'::regclass
  ) then
    alter table public.reports
      add constraint reports_resolved_at_check
      check (resolved_at is null or status = 'resolved');
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'reports_faculty_code_fkey'
      and conrelid = 'public.reports'::regclass
  ) then
    alter table public.reports
      add constraint reports_faculty_code_fkey
      foreign key (faculty_code) references public.faculties(code)
      on update cascade on delete set null;
  end if;
end
$$;

create unique index if not exists reports_ticket_code_key
  on public.reports (ticket_code);
create index if not exists reports_faculty_code_idx
  on public.reports (faculty_code, created_at desc);
create index if not exists reports_campus_zone_idx
  on public.reports (campus_zone);

-- ---------------------------------------------------------------------------
-- 6. Ticket legible + coherencia de resolved_at
-- ---------------------------------------------------------------------------

-- Alfabeto de 31 símbolos sin caracteres ambiguos (0/O, 1/I, U).
-- 31^4 ≈ 923.521 combinaciones: suficiente para el volumen de un campus.
create or replace function public.generate_ticket_code()
returns text
language plpgsql
volatile
as $$
declare
  alphabet constant text := '23456789ABCDEFGHJKLMNPQRSTVWXYZ';
  candidate text;
  attempt integer := 0;
begin
  loop
    candidate := 'UAGRM-'
      || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1)
      || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1)
      || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1)
      || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);

    exit when not exists (
      select 1 from public.reports where ticket_code = candidate
    );

    attempt := attempt + 1;
    if attempt >= 25 then
      raise exception 'No se pudo generar un ticket_code único tras % intentos', attempt;
    end if;
  end loop;

  return candidate;
end;
$$;

create or replace function public.reports_set_ticket_code()
returns trigger
language plpgsql
as $$
begin
  if new.ticket_code is null or btrim(new.ticket_code) = '' then
    new.ticket_code := public.generate_ticket_code();
  end if;
  return new;
end;
$$;

drop trigger if exists reports_set_ticket_code on public.reports;
create trigger reports_set_ticket_code
  before insert on public.reports
  for each row
  execute function public.reports_set_ticket_code();

-- Backfill de filas de Fase 1. Idempotente: solo toca las que siguen en NULL.
update public.reports
set ticket_code = public.generate_ticket_code()
where ticket_code is null;

-- resolved_at se deriva del estado: la API no puede desincronizarlos.
create or replace function public.reports_sync_resolved_at()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'resolved' then
    new.resolved_at := coalesce(new.resolved_at, now());
  else
    new.resolved_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists reports_sync_resolved_at on public.reports;
create trigger reports_sync_resolved_at
  before insert or update on public.reports
  for each row
  execute function public.reports_sync_resolved_at();

-- ---------------------------------------------------------------------------
-- 7. public.admin_users
-- ---------------------------------------------------------------------------
-- El acceso al panel NO lo decide el cliente: la fila de esta tabla, buscada
-- por el correo del JWT, es la única fuente de autorización.
--
-- faculty_scope:
--   NULL o 'ALL' -> toda la UAGRM
--   'FICCT'      -> solo reportes con faculty_code = 'FICCT'
-- No se usa FK porque 'ALL' no es una facultad; la API valida contra
-- public.faculties antes de escribir.

create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null
    constraint admin_users_email_lower_check
    check (email = lower(btrim(email))),
  full_name text
    constraint admin_users_full_name_check
    check (full_name is null or char_length(btrim(full_name)) between 2 and 120),
  role text not null default 'operador'
    constraint admin_users_role_check
    check (role in ('superadmin', 'autoridad', 'operador')),
  faculty_scope text
    constraint admin_users_faculty_scope_check
    check (faculty_scope is null or faculty_scope = 'ALL' or faculty_scope ~ '^[A-Z]{2,12}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint admin_users_email_key unique (email),
  constraint admin_users_email_format_check
    check (email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
);

create index if not exists admin_users_role_idx
  on public.admin_users (role)
  where is_active;

-- ---------------------------------------------------------------------------
-- 8. Row Level Security de Fase 2
-- ---------------------------------------------------------------------------
-- Modelo:
--   * service_role  -> acceso total (lo usa el servidor de Next.js, nunca el
--                      navegador).
--   * authenticated -> lectura acotada por facultad; NUNCA escritura. Toda
--                      escritura pasa por los Route Handlers, que validan el
--                      rol antes de tocar la fila. Dar UPDATE directo a
--                      authenticated permitiría a un `operador` saltarse la
--                      validación de rol llamando a PostgREST con su JWT.
--   * anon          -> sin acceso.

-- Helper: fila del admin autenticado. SECURITY DEFINER para poder leer
-- admin_users desde una política sin recursión de RLS.
create or replace function public.current_admin()
returns table (role text, faculty_scope text, is_active boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select a.role, a.faculty_scope, a.is_active
  from public.admin_users a
  where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

revoke all on function public.current_admin() from public;
grant execute on function public.current_admin() to authenticated;

alter table public.admin_users enable row level security;
alter table public.faculties enable row level security;

drop policy if exists admin_users_service_role_all on public.admin_users;
create policy admin_users_service_role_all
  on public.admin_users
  for all
  to service_role
  using (true)
  with check (true);

-- Un admin puede leer su propia fila (para que la UI sepa su rol sin pedir
-- nada al servidor), nada más.
drop policy if exists admin_users_self_select on public.admin_users;
create policy admin_users_self_select
  on public.admin_users
  for select
  to authenticated
  using (email = lower(coalesce(auth.jwt() ->> 'email', '')));

drop policy if exists faculties_service_role_all on public.faculties;
create policy faculties_service_role_all
  on public.faculties
  for all
  to service_role
  using (true)
  with check (true);

drop policy if exists faculties_authenticated_select on public.faculties;
create policy faculties_authenticated_select
  on public.faculties
  for select
  to authenticated
  using (true);

-- Lectura de reportes acotada por el alcance del admin. Defensa en
-- profundidad: el panel lee con service_role, pero si alguien consulta
-- PostgREST con su JWT solo ve lo que le corresponde.
drop policy if exists reports_admin_select on public.reports;
create policy reports_admin_select
  on public.reports
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.current_admin() ca
      where ca.is_active
        and (
          ca.role = 'superadmin'
          or ca.faculty_scope is null
          or ca.faculty_scope = 'ALL'
          or ca.faculty_scope = reports.faculty_code
        )
    )
  );

-- ---------------------------------------------------------------------------
-- 9. KPIs agregados para el panel (public.admin_report_stats)
-- ---------------------------------------------------------------------------
-- Se resuelve en la base para no traer todas las filas al servidor solo para
-- contar. p_faculty NULL o 'ALL' = toda la UAGRM.

create or replace function public.admin_report_stats(p_faculty text default null)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with scoped as (
    select *
    from public.reports
    where p_faculty is null
       or p_faculty = 'ALL'
       or faculty_code = p_faculty
  )
  select jsonb_build_object(
    'total', (select count(*) from scoped),
    'byStatus', coalesce((
      select jsonb_object_agg(s.status, s.n)
      from (select status, count(*) as n from scoped group by status) s
    ), '{}'::jsonb),
    'byIncidentType', coalesce((
      select jsonb_object_agg(t.incident_type, t.n)
      from (select incident_type, count(*) as n from scoped group by incident_type) t
    ), '{}'::jsonb),
    'byFaculty', coalesce((
      select jsonb_agg(jsonb_build_object('facultyCode', f.faculty_code, 'count', f.n) order by f.n desc)
      from (select faculty_code, count(*) as n from scoped group by faculty_code) f
    ), '[]'::jsonb),
    'byZone', coalesce((
      select jsonb_agg(jsonb_build_object('campusZone', z.campus_zone, 'count', z.n) order by z.n desc)
      from (select campus_zone, count(*) as n from scoped group by campus_zone) z
    ), '[]'::jsonb),
    'resolvedLast7Days', (
      select count(*) from scoped
      where status = 'resolved' and resolved_at >= now() - interval '7 days'
    ),
    'avgResolutionHours', (
      select round(avg(extract(epoch from (resolved_at - created_at)) / 3600)::numeric, 1)
      from scoped
      where resolved_at is not null
    )
  )
$$;

revoke all on function public.admin_report_stats(text) from public;
grant execute on function public.admin_report_stats(text) to service_role;

-- ---------------------------------------------------------------------------
-- 10. Primer superadmin (manual, una sola vez)
-- ---------------------------------------------------------------------------
-- Después de crear el usuario en Supabase Auth (Authentication -> Users ->
-- Add user, o simplemente iniciando sesión con Google una vez), registrar su
-- correo como superadmin. Ejecutar en el SQL Editor reemplazando el correo:
--
--   insert into public.admin_users (email, full_name, role, faculty_scope)
--   values ('tu.correo@gmail.com', 'Nombre Apellido', 'superadmin', 'ALL')
--   on conflict (email) do update
--     set role = 'superadmin', is_active = true;
--
-- Sin esta fila, el login con Google funciona pero /admin responde
-- "correo no autorizado" (por diseño: el acceso lo decide la tabla, no el
-- proveedor de identidad).
