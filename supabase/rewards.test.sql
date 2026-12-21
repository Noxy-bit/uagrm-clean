\set ON_ERROR_STOP on
insert into auth.users(id,email,email_confirmed_at) values
 ('11111111-1111-4111-8111-111111111111','student@example.test',now()),
 ('22222222-2222-4222-8222-222222222222','unconfirmed@example.test',null);
insert into public.admin_users(id,email,role,is_active,faculty_scope) values
 ('33333333-3333-4333-8333-333333333333','admin@example.test','superadmin',true,'FICCT'),
 ('33333333-3333-4333-8333-333333333334','authority@example.test','autoridad',true,'ALL'),
 ('33333333-3333-4333-8333-333333333335','scoped@example.test','autoridad',true,'FICCT');
insert into public.reports(id, user_type, register_number, incident_type, latitude, longitude, photo_path, photo_mime_type, photo_size_bytes, student_account_id)
select ('44444444-4444-4444-8444-44444444444' || i)::uuid, 'student','123456789','waste',-17.78,-63.18,'local/' || i,'image/jpeg',100,
 case i when 1 then '11111111-1111-4111-8111-111111111111'::uuid when 2 then '22222222-2222-4222-8222-222222222222'::uuid end
from generate_series(1,3) i;

select count(*) from public.reward_update_report('44444444-4444-4444-8444-444444444441',0,'33333333-3333-4333-8333-333333333333','{"resolution_note":"Verificado"}');
select count(*) from public.reward_update_report('44444444-4444-4444-8444-444444444441',1,'33333333-3333-4333-8333-333333333333','{"resolution_note":"Verificado"}');
do $$ begin
  begin
    perform public.reward_update_report('44444444-4444-4444-8444-444444444442',0,'33333333-3333-4333-8333-333333333335','{"resolution_note":"Verificado"}');
    raise exception 'scoped authority reached an unassigned report';
  exception when insufficient_privilege then
    if sqlerrm <> 'report_outside_scope' then raise; end if;
  end;
  if not exists (select 1 from public.reward_update_report('44444444-4444-4444-8444-444444444442',0,'33333333-3333-4333-8333-333333333334','{"resolution_note":"Verificado"}')) then
    raise exception 'global authority could not resolve unassigned report';
  end if;
end $$;
select count(*) from public.reward_update_report('44444444-4444-4444-8444-444444444443',0,'33333333-3333-4333-8333-333333333333','{"resolution_note":"Verificado"}');

insert into public.reward_catalog(id,name,category,points_cost,stock) values
 ('55555555-5555-4555-8555-555555555551','Cuaderno','cuaderno',20,1),
 ('55555555-5555-4555-8555-555555555552','Calculadora','calculadora',20,1);
do $$
declare
  student uuid := '11111111-1111-4111-8111-111111111111';
  first_item uuid := '55555555-5555-4555-8555-555555555551';
  second_item uuid := '55555555-5555-4555-8555-555555555552';
  req uuid := gen_random_uuid();
  redemption uuid;
begin
  if (select count(*) from public.reward_ledger) <> 1 or public.reward_balance(student) <> 20 then
    raise exception 'duplicate, anonymous or unverified award';
  end if;
  begin
    perform public.reward_redeem(student,first_item,req,19);
    raise exception 'unexpected success' using errcode = 'XX000';
  exception when raise_exception then if sqlerrm <> 'price_changed' then raise; end if; end;
  if public.reward_balance(student) <> 20 or (select stock from public.reward_catalog where id = first_item) <> 1 then
    raise exception 'stale price consumed balance or stock';
  end if;
  redemption := (public.reward_redeem(student,first_item,req,20)).id;
  update public.reward_catalog set points_cost = 21 where id = first_item;
  if (public.reward_redeem(student,first_item,req,20)).id <> redemption then raise exception 'retry duplicated'; end if;
  begin
    perform public.reward_redeem(student,first_item,gen_random_uuid(),21);
    raise exception 'unexpected success' using errcode = 'XX000';
  exception when raise_exception then if sqlerrm <> 'out_of_stock' then raise; end if; end;
  begin
    perform public.reward_redeem(student,second_item,gen_random_uuid(),20);
    raise exception 'unexpected success' using errcode = 'XX000';
  exception when raise_exception then if sqlerrm <> 'insufficient_points' then raise; end if; end;
  if public.reward_balance(student) <> 0 or (select stock from public.reward_catalog where id = first_item) <> 0 then
    raise exception 'invalid reservation';
  end if;
  update public.reward_catalog set stock = 3 where id = first_item and stock = 1;
  if found then raise exception 'stale catalog edit overwrote the reservation'; end if;
  update public.reward_catalog set stock = 0 where id = first_item and stock = 0;
  if not found then raise exception 'fresh catalog edit was rejected'; end if;
  perform public.reward_decide(redemption,'rejected');
  perform public.reward_decide(redemption,'rejected');
  if public.reward_balance(student) <> 20 or (select stock from public.reward_catalog where id = first_item) <> 1 then
    raise exception 'invalid refund';
  end if;
end $$;

set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', false);
do $$ begin
  if exists (select 1 from public.reward_ledger) or exists (select 1 from public.reward_redemptions) or exists (select 1 from public.reward_profiles) then
    raise exception 'private reward data visible to another user';
  end if;
  if has_function_privilege('public.reward_decide(uuid,text)', 'execute') then raise exception 'admin routine exposed'; end if;
end $$;
set role anon;
do $$ begin
  if (select count(*) from public.reward_leaderboard()) <> 1 then raise exception 'leaderboard unavailable'; end if;
  if has_table_privilege('public.reward_ledger', 'select') then raise exception 'ledger exposed'; end if;
end $$;
reset role;
select 'Rewards: verified resolution, duplicate/anonymous exclusion, balance, stock, retry, refund and RLS verified.' as result;
