-- Trinorya cost cap: count tokens of failed readings too (PR #25). Apply in the Supabase SQL Editor when PR #25 is published.
-- Only dt_journey_finish changes. Same signature and grants as in preview-credits.sql.
create or replace function public.dt_journey_finish(p_user uuid,p_id uuid,p_record jsonb,p_in int,p_out int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.dt_journey_requests%rowtype; resp jsonb; w int; s jsonb := public.trn_settings();
begin
  perform public.dt_wallet_open(p_user);
  select * into r from public.dt_journey_requests where owner=p_user and id=p_id for update;
  if not found or r.state='failed' then return jsonb_build_object('ok',false,'reason','failed'); end if;
  if r.state='done' then return jsonb_build_object('ok',true,'response',r.response); end if;
  if p_record is null then
    perform public.dt_journey_release(p_user,p_id);
    -- The visitor is refunded, but tokens already spent (specialist helpers) still count toward the monthly cost cap.
    if greatest(coalesce(p_in,0),0)+greatest(coalesce(p_out,0),0) > 0 then
      update public.trn_usage set input_tokens=greatest(coalesce(p_in,0),0), output_tokens=greatest(coalesce(p_out,0),0),
        cost_sek=(greatest(coalesce(p_in,0),0)*coalesce((s->>'priceInUsd')::numeric,0)
          + greatest(coalesce(p_out,0),0)*coalesce((s->>'priceOutUsd')::numeric,0))/1000000*coalesce((s->>'usdSek')::numeric,11)
        where id=r.usage_id;
    end if;
    return jsonb_build_object('ok',true);
  end if;
  w:=public.dt_journey_reconcile(p_user);
  if exists(select 1 from public.dt_journey_requests where owner=p_user and id=p_id and state='failed') then
    return jsonb_build_object('ok',false,'reason','expired'); end if;
  resp:=p_record->'response';
  if (p_record->>'request_id')::uuid is distinct from p_id or coalesce(resp->>'session_id','')=''
    or (p_record->>'session_id') is distinct from (resp->>'session_id') or jsonb_typeof(resp->'answer') is distinct from 'object'
    or (r.parent_session is not null and r.parent_session is distinct from (resp->>'session_id'))
    or (r.provider_session is not null and r.provider_session is distinct from (resp->>'session_id'))
    or (r.provider_turn is not null and r.provider_turn is distinct from (resp#>>'{trace,turn_id}')) then
    raise exception 'Missing completed answer'; end if;
  resp:=resp || jsonb_build_object('receipt',jsonb_build_object('request_id',p_id,'cost',r.cost,'daily_cost',r.daily_part,'beta_cost',r.cost-r.daily_part,'balance',w,'source',r.entitlement));
  perform public.trn_save_reading_turn(p_user,p_record || jsonb_build_object('response',resp,'cost',r.cost));
  if r.entitlement like 'included_%' then
    update public.dt_journey_tickets set uses=uses+1,session_id=resp->>'session_id' where owner=p_user and id=r.ticket;
  end if;
  if (public.trn_finish(r.usage_id,p_user,p_in,p_out,true)->>'ok')::boolean is not true then
    raise exception 'Usage settlement failed';
  end if;
  update public.dt_journey_requests set state='done',response=resp where owner=p_user and id=p_id;
  return jsonb_build_object('ok',true,'response',resp);
end $$;
