begin;

alter table public.reports add column if not exists student_account_id uuid
  references auth.users(id) on delete set null;

create table if not exists public.reward_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  alias uuid not null unique default gen_random_uuid(),
  preferences text[] not null default '{}'
    check (preferences <@ array['ropa','utiles','calculadora','cuaderno'])
);
create table if not exists public.reward_catalog (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 100),
  photo_url text check (photo_url is null or (length(photo_url) <= 500 and photo_url ~ '^https://')),
  category text not null check (category in ('ropa','utiles','calculadora','cuaderno')),
  points_cost int not null check (points_cost between 1 and 1000000),
  stock int not null check (stock >= 0),
  active boolean not null default true
);
create table if not exists public.reward_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.reward_profiles(user_id) on delete cascade,
  event_key text not null unique,
  report_id uuid unique,
  points int not null check (points <> 0),
  created_at timestamptz not null default now()
);
create index if not exists reward_ledger_user_idx on public.reward_ledger(user_id, created_at);
create table if not exists public.reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.reward_profiles(user_id) on delete cascade,
  catalog_id uuid not null references public.reward_catalog(id),
  request_id uuid not null,
  item_name text not null,
  points_cost int not null check (points_cost > 0),
  status text not null default 'pending' check (status in ('pending','approved','rejected','delivered')),
  created_at timestamptz not null default now(),
  unique(user_id, request_id)
);

alter table public.reward_profiles enable row level security;
alter table public.reward_catalog enable row level security;
alter table public.reward_ledger enable row level security;
alter table public.reward_redemptions enable row level security;
revoke all on public.reward_profiles, public.reward_catalog, public.reward_ledger, public.reward_redemptions from public, anon, authenticated;
grant select on public.reward_profiles, public.reward_catalog, public.reward_ledger, public.reward_redemptions to authenticated;
grant all on public.reward_profiles, public.reward_catalog, public.reward_ledger, public.reward_redemptions to service_role;

drop policy if exists reward_profile_owner on public.reward_profiles;
create policy reward_profile_owner on public.reward_profiles for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists reward_ledger_owner on public.reward_ledger;
create policy reward_ledger_owner on public.reward_ledger for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists reward_redemption_owner on public.reward_redemptions;
create policy reward_redemption_owner on public.reward_redemptions for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists reward_catalog_active on public.reward_catalog;
create policy reward_catalog_active on public.reward_catalog for select to authenticated using (active);

create or replace function public.reward_leaderboard()
returns table(alias uuid, points bigint)
language sql stable security definer set search_path = ''
as $$
  select p.alias, sum(l.points) as points
  from public.reward_profiles p join public.reward_ledger l on l.user_id = p.user_id
  where l.report_id is not null
  group by p.alias order by points desc, p.alias limit 20
$$;
revoke all on function public.reward_leaderboard() from public;
grant execute on function public.reward_leaderboard() to anon, authenticated, service_role;

create or replace function public.reward_balance(p_user uuid)
returns bigint
language sql stable security invoker set search_path = ''
as $$
  select coalesce(sum(points), 0) from public.reward_ledger where user_id = p_user
$$;
revoke all on function public.reward_balance(uuid) from public, anon, authenticated;
grant execute on function public.reward_balance(uuid) to service_role;

create or replace function public.reward_update_report(p_id uuid, p_revision bigint, p_admin uuid, p_patch jsonb)
returns setof public.reports
language plpgsql security definer set search_path = ''
as $$
declare
  ticket public.reports;
  changed public.reports;
  reviewer public.admin_users;
begin
  select * into reviewer from public.admin_users where id = p_admin and is_active
    and role in ('superadmin', 'autoridad') for share;
  if not found then raise exception 'reviewer_not_authorized' using errcode = '42501'; end if;
  select * into ticket from public.reports where id = p_id and revision = p_revision for update;
  if not found then return; end if;
  if reviewer.role <> 'superadmin' and reviewer.faculty_scope is not null
      and reviewer.faculty_scope <> 'ALL' and reviewer.faculty_scope is distinct from ticket.faculty_code then
    raise exception 'report_outside_scope' using errcode = '42501';
  end if;
  update public.reports set
    status = 'resolved',
    resolution_note = case when p_patch ? 'resolution_note' then p_patch->>'resolution_note' else ticket.resolution_note end,
    campus_zone = case when p_patch ? 'campus_zone' then p_patch->>'campus_zone' else ticket.campus_zone end,
    faculty_code = case when p_patch ? 'faculty_code' then p_patch->>'faculty_code' else ticket.faculty_code end
  where id = p_id returning * into changed;
  if ticket.status <> 'resolved' and ticket.user_type = 'student' and ticket.student_account_id is not null and exists (
    select 1 from auth.users where id = ticket.student_account_id and email_confirmed_at is not null
      and lower(email) <> lower(reviewer.email)
  ) then
    insert into public.reward_profiles(user_id) values (ticket.student_account_id) on conflict do nothing;
    perform 1 from public.reward_profiles where user_id = ticket.student_account_id for update;
    insert into public.reward_ledger(user_id, event_key, report_id, points)
      values (ticket.student_account_id, 'award:' || ticket.id, ticket.id, 20)
      on conflict (report_id) do nothing;
  end if;
  return next changed;
end
$$;

drop function if exists public.reward_redeem(uuid,uuid,uuid);
create or replace function public.reward_redeem(p_user uuid, p_catalog uuid, p_request uuid, p_expected_cost int)
returns public.reward_redemptions
language plpgsql security definer set search_path = ''
as $$
declare item public.reward_catalog; result public.reward_redemptions;
begin
  if not exists (select 1 from auth.users where id = p_user and email_confirmed_at is not null) then
    raise exception 'unverified_account' using errcode = '42501';
  end if;
  insert into public.reward_profiles(user_id) values (p_user) on conflict do nothing;
  perform 1 from public.reward_profiles where user_id = p_user for update;
  select * into result from public.reward_redemptions where user_id = p_user and request_id = p_request;
  if found then
    if result.catalog_id <> p_catalog then raise exception 'request_conflict' using errcode = 'P0001'; end if;
    if result.points_cost is distinct from p_expected_cost then raise exception 'price_changed' using errcode = 'P0001'; end if;
    return result;
  end if;
  select * into item from public.reward_catalog where id = p_catalog and active and stock > 0 for update;
  if not found then raise exception 'out_of_stock' using errcode = 'P0001'; end if;
  if item.points_cost is distinct from p_expected_cost then raise exception 'price_changed' using errcode = 'P0001'; end if;
  if (select coalesce(sum(points), 0) from public.reward_ledger where user_id = p_user) < item.points_cost then
    raise exception 'insufficient_points' using errcode = 'P0001';
  end if;
  insert into public.reward_redemptions(user_id, catalog_id, request_id, item_name, points_cost)
    values (p_user, p_catalog, p_request, item.name, item.points_cost) returning * into result;
  update public.reward_catalog set stock = stock - 1 where id = item.id;
  insert into public.reward_ledger(user_id,event_key,points) values(p_user,'reserve:' || result.id,-item.points_cost);
  return result;
end
$$;

create or replace function public.reward_decide(p_id uuid, p_status text)
returns public.reward_redemptions
language plpgsql security invoker set search_path = ''
as $$
declare result public.reward_redemptions;
begin
  select * into result from public.reward_redemptions where id = p_id;
  if not found then raise exception 'redemption_missing' using errcode = 'P0001'; end if;
  perform 1 from public.reward_profiles where user_id = result.user_id for update;
  select * into result from public.reward_redemptions where id = p_id;
  if result.status = p_status then return result; end if;
  if not ((result.status = 'pending' and p_status in ('approved','rejected'))
       or (result.status = 'approved' and p_status in ('delivered','rejected'))) then
    raise exception 'invalid_transition' using errcode = 'P0001';
  end if;
  if p_status = 'rejected' then
    update public.reward_catalog set stock = stock + 1 where id = result.catalog_id;
    insert into public.reward_ledger(user_id,event_key,points)
      values (result.user_id,'refund:' || result.id,result.points_cost);
  end if;
  update public.reward_redemptions set status = p_status where id = p_id returning * into result;
  return result;
end
$$;

revoke all on function public.reward_update_report(uuid,bigint,uuid,jsonb),
  public.reward_redeem(uuid,uuid,uuid,int), public.reward_decide(uuid,text) from public, anon, authenticated;
grant execute on function public.reward_update_report(uuid,bigint,uuid,jsonb),
  public.reward_redeem(uuid,uuid,uuid,int), public.reward_decide(uuid,text) to service_role;

commit;
