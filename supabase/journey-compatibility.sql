-- Apply in the same transaction after preview-identity.sql, journey-readings.sql and preview-credits.sql.
-- Keep earlier browser builds working against the same wallet and UTC daily grant.
create or replace function public.dt_claim_daily(p_day date) returns jsonb
language plpgsql security definer set search_path='' as $$
declare claim jsonb; d date:=public.dt_journey_day();
begin
  if auth.uid() is null then return jsonb_build_object('ok',false,'reason','login'); end if;
  if p_day is null or p_day not between d-1 and d+1 then return jsonb_build_object('ok',false,'reason','day'); end if;
  claim:=public.dt_journey_daily();
  return jsonb_build_object('ok',true,'already',claim->'already','balance',claim#>'{wallet,balance}',
    'credits',case when (claim->>'already')::boolean then 0 else (claim#>>'{wallet,claim,credits}')::int end);
end $$;

create or replace function public.dt_spend(p_item text, p_ref text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  price int := (public.dt_credit_settings() -> 'prices' ->> p_item)::int;
  b int;
  nb int;
begin
  if me is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  if price is null or price < 0 then return jsonb_build_object('ok', false, 'reason', 'item'); end if;
  if p_ref is null or p_ref !~ '^[A-Za-z0-9._#:-]{1,80}$' then return jsonb_build_object('ok', false, 'reason', 'ref'); end if;
  b := public.dt_journey_reconcile(me);
  if p_item='deck_artwork' and (exists(select 1 from public.dt_journey_cards where owner=me and card=p_ref)
      or exists(select 1 from public.dt_identity_assignments a cross join lateral jsonb_array_elements(a.assignment) assigned
                where a.user_id=me and assigned->>'id'=p_ref)) then
    return jsonb_build_object('ok',true,'already',true,'balance',b);
  end if;
  if exists (select 1 from public.dt_credit_log l where l.user_id = me and l.kind = 'spend' and l.item = p_item and l.ref = p_ref) then
    return jsonb_build_object('ok', true, 'already', true, 'balance', b);
  end if;
  nb := public.dt_change(me, -price, 'spend', p_item, p_ref, null);
  if nb is null then return jsonb_build_object('ok', false, 'reason', 'credits', 'price', price, 'balance', b); end if;
  return jsonb_build_object('ok', true, 'balance', nb, 'price', price);
end $$;

create or replace function public.trn_begin(p_user uuid, p_methods text[], p_depth text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s jsonb := public.trn_settings();
  allowed text[] := array['western', 'bazi', 'thai', 'vedic', 'tarot', 'numerology', 'fengshui'];
  need int;
  lim int := coalesce((s ->> 'dailyCredits')::int, 10);
  v_used int;
  from_free int;
  from_wallet int;
  bal int;
  uid bigint;
begin
  if p_user is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  if p_methods is null or array_length(p_methods, 1) is null or not (p_methods <@ allowed) then
    return jsonb_build_object('ok', false, 'reason', 'methods');
  end if;
  if p_depth not in ('quick', 'std', 'det') then return jsonb_build_object('ok', false, 'reason', 'depth'); end if;
  if not coalesce((s ->> 'enabled')::boolean, false) then return jsonb_build_object('ok', false, 'reason', 'off'); end if;
  if public.trn_month_cost() >= coalesce((s ->> 'monthlyCapSek')::numeric, 0) then
    return jsonb_build_object('ok', false, 'reason', 'cap');
  end if;
  -- Acquire the wallet before the quota lock, and reconcile stale holds before checking funds.
  perform public.dt_journey_reconcile(p_user);
  need := public.trn_credit_cost(p_methods, p_depth);
  insert into public.trn_quota (user_id, day, used) values (p_user, current_date, 0) on conflict do nothing;
  select q.used into v_used from public.trn_quota q where q.user_id = p_user and q.day = current_date for update;
  from_free := least(need, greatest(lim - v_used, 0));
  from_wallet := need - from_free;
  if from_wallet > 0 then
    select w.balance into bal from public.dt_wallet w where w.user_id = p_user for update;
    if bal is null or bal < from_wallet then
      return jsonb_build_object('ok', false, 'reason', 'credits', 'used', v_used, 'limit', lim, 'wallet', coalesce(bal, 0));
    end if;
  end if;
  update public.trn_quota q set used = q.used + from_free where user_id = p_user and day = current_date;
  insert into public.trn_usage (methods, depth, credits, wallet_credits) values (p_methods, p_depth, need, from_wallet) returning id into uid;
  if from_wallet > 0 then
    bal := public.dt_change(p_user, -from_wallet, 'trinorya', 'trinorya', uid::text, null);
  end if;
  return jsonb_build_object('ok', true, 'usage', uid, 'credits', need, 'used', v_used + from_free, 'limit', lim,
    'fromWallet', from_wallet, 'wallet', bal,
    'model', s ->> 'model', 'maxOutputTokens', coalesce((s ->> 'maxOutputTokens')::int, 1200));
end $$;

alter table public.dt_wallet enable row level security;
alter table public.dt_credit_log enable row level security;
alter table public.trn_quota enable row level security;
alter table public.trn_usage enable row level security;

-- Supabase may grant these roles relation-level TRUNCATE by default. RLS does not guard TRUNCATE.
revoke all on public.dt_wallet,public.dt_credit_log,public.trn_quota,public.trn_usage from public,anon,authenticated;
grant select on public.dt_wallet,public.dt_credit_log,public.trn_usage to authenticated;
revoke all on sequence public.dt_credit_log_id_seq,public.trn_usage_id_seq,public.trn_reading_turns_id_seq
  from public,anon,authenticated;

-- Only the service can reserve, complete, or refund a usage row for an explicit account.
revoke all on function public.trn_begin(uuid,text[],text),public.trn_finish(bigint,uuid,int,int,boolean),
  public.dt_wallet_open(uuid),public.dt_change(uuid,int,text,text,text,text) from public,anon,authenticated;
grant execute on function public.trn_begin(uuid,text[],text),public.trn_finish(bigint,uuid,int,int,boolean) to service_role;
revoke all on function public.dt_claim_daily(date),public.dt_spend(text,text) from public,anon,authenticated;
grant execute on function public.dt_claim_daily(date),public.dt_spend(text,text) to authenticated;
notify pgrst,'reload schema';
