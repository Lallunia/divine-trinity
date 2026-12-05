-- Run in an isolated database after journey-compatibility.sql. Roll back all synthetic data.
begin;
do $$
declare u uuid:=gen_random_uuid(); c jsonb; r jsonb; usage_id bigint; previous_day date:=public.dt_journey_day()-1;
begin
  insert into auth.users(id) values(u);
  perform set_config('request.jwt.claim.sub',u::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',u)::text,true);
  -- An account already funded under the original policy keeps its balance at upgrade.
  perform public.dt_change(u,7,'daily','daily_card',previous_day::text,null);
  if (public.dt_journey_wallet()->>'balance')::int<>107 then raise exception 'Historical grant changed'; end if;
  c:=public.dt_claim_daily(public.dt_journey_day());
  if c->>'balance'<>'117' or c->>'credits'<>'10' then raise exception 'Old claim response %',c; end if;
  c:=public.dt_journey_daily();
  if c->>'already'<>'true' or c#>>'{wallet,balance}'<>'117' then raise exception 'Cross-client grant duplicated %',c; end if;
  c:=public.dt_spend('tarot_session','legacy-ref');
  r:=public.dt_spend('tarot_session','legacy-ref');
  if r->>'already'<>'true' or (public.dt_journey_wallet()->>'dailyRemaining')::int<>5 then raise exception 'Legacy purchase accounting'; end if;

  -- Old rate limits are preserved for old callers. Once they reach the wallet, consume daily funds first.
  insert into public.trn_quota(user_id,day,used) values(u,current_date,100);
  r:=public.trn_begin(u,array['tarot'],'quick');
  if r->>'fromWallet'<>'1' or (public.dt_journey_wallet()->>'dailyRemaining')::int<>4 then raise exception 'Legacy reservation %',r; end if;
  usage_id:=(r->>'usage')::bigint;
  perform public.trn_finish(usage_id,u,0,0,false);
  perform public.trn_finish(usage_id,u,0,0,false);
  if (public.dt_journey_wallet()->>'dailyRemaining')::int<>5 then raise exception 'Legacy refund'; end if;

  r:=public.trn_begin(u,array['tarot'],'quick');
  usage_id:=(r->>'usage')::bigint;
  -- Move the simulated debit and daily bucket across midnight.
  update public.dt_credit_log set created_at=now()-interval '1 day' where user_id=u and kind='trinorya' and ref=usage_id::text;
  update public.dt_journey_cards set day=previous_day where owner=u;
  perform public.trn_finish(usage_id,u,0,0,false);
  if (public.dt_my_wallet()->>'balance')::int<>107 then raise exception 'Expired refund revived old funds'; end if;
  if (select sum(delta) from public.dt_credit_log where user_id=u)<>107 then raise exception 'Ledger disagrees'; end if;

  if has_table_privilege('authenticated','public.dt_credit_log','TRUNCATE')
    or has_table_privilege('anon','public.trn_reading_turns','TRUNCATE')
    or has_table_privilege('authenticated','public.dt_journey_requests','SELECT')
    or has_function_privilege('authenticated','public.trn_finish(bigint,uuid,int,int,boolean)','EXECUTE')
    or has_function_privilege('authenticated','public.trn_begin(uuid,text[],text)','EXECUTE')
    or has_function_privilege('anon','public.dt_journey_wallet()','EXECUTE')
    or not has_function_privilege('authenticated','public.dt_claim_daily(date)','EXECUTE')
    or not has_function_privilege('service_role','public.dt_journey_finish(uuid,uuid,jsonb,int,int)','EXECUTE') then
    raise exception 'Unexpected production grant';
  end if;
end $$;
rollback;
