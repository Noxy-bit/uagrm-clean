-- supabase/schema.sql
-- Fase 1 — Persistencia en Supabase.
--
-- Contrato exacto que esperan:
--   * src/app/api/reports/route.ts
--   * src/app/api/health/route.ts
--   * src/modules/report/lib/{catalogs,validators,compressImage}.ts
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
    check (incident_type in ('waste', 'bathroom', 'lighting', 'furniture', 'other')),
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
