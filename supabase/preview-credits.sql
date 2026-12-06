-- Journey credit ledger. Requires the existing beta wallet, identity assignments and saved reading functions.
-- The wallet balance includes today's unspent reveal credits. All mutations take the same wallet lock.
create table if not exists public.dt_journey_cards (
  owner uuid not null references auth.users on delete cascade, day date not null, card text not null,
  edition text not null default 'Celestial Genesis', duplicate boolean not null, amount int not null check(amount >= 0),
  remaining int not null check(remaining >= 0 and remaining <= amount), primary key(owner,day)
);
create table if not exists public.dt_journey_tickets (
  owner uuid not null references auth.users on delete cascade, id uuid not null, day date not null,
  paid boolean not null, session_id text, uses int not null default 0 check(uses between 0 and 2),
  primary key(owner,id)
);
create table if not exists public.dt_journey_requests (
  owner uuid not null references auth.users on delete cascade, id uuid not null, fingerprint text not null,
  usage_id bigint not null references public.trn_usage(id), day date not null, cost int not null,
  daily_part int not null, ticket uuid, entitlement text not null, state text not null default 'pending'
  check(state in ('pending','done','failed')), opened timestamptz not null default now(), response jsonb,
  primary key(owner,id)
);
alter table public.dt_journey_requests add column if not exists parent_session text;
alter table public.dt_journey_requests add column if not exists provider_session text;
alter table public.dt_journey_requests add column if not exists provider_turn text;
alter table public.dt_journey_cards enable row level security;
alter table public.dt_journey_tickets enable row level security;
alter table public.dt_journey_requests enable row level security;
revoke all on public.dt_journey_cards, public.dt_journey_tickets, public.dt_journey_requests from public, anon, authenticated;
create index if not exists dt_journey_pending on public.dt_journey_requests(owner,opened) where state='pending';
create index if not exists dt_journey_ticket_day on public.dt_journey_tickets(owner,day);

create or replace function public.dt_journey_day() returns date language sql stable set search_path='' as $$
  select (now() at time zone 'UTC')::date
$$;

-- Attribute new debits to their daily bucket. Historical grants keep their original terms.
alter table public.dt_credit_log add column if not exists journey_daily_part integer not null default 0
  check (journey_daily_part >= 0 and journey_daily_part <= abs(delta::bigint));

-- Existing wallet readers (including open tabs) must see expired credits removed before they spend.
create or replace function public.dt_wallet_open(p_user uuid) returns integer
language plpgsql security definer set search_path='' as $$
declare
  opening int := greatest(0,coalesce((public.dt_credit_settings()->>'startCredits')::int,100));
  b int;
  expired record;
begin
  insert into public.dt_wallet(user_id,balance) values (p_user,opening) on conflict do nothing;
  if found and opening>0 then
    insert into public.dt_credit_log(user_id,delta,balance_after,kind,note)
      values(p_user,opening,opening,'start','Beta-startkrediter');
  end if;
  select balance into strict b from public.dt_wallet where user_id=p_user for update;
  for expired in select day,remaining from public.dt_journey_cards
      where owner=p_user and day<public.dt_journey_day() and remaining>0 order by day loop
    b:=b-expired.remaining;
    update public.dt_wallet set balance=b,updated_at=now() where user_id=p_user;
    insert into public.dt_credit_log(user_id,delta,balance_after,kind,item,ref,note)
      values(p_user,-expired.remaining,b,'spend','daily_expiry',expired.day::text,'Expired daily credits');
    update public.dt_journey_cards set remaining=0 where owner=p_user and day=expired.day;
  end loop;
  return b;
end $$;

-- Centralize daily-first accounting for both versions of the site and admin adjustments.
create or replace function public.dt_change(p_user uuid,p_delta int,p_kind text,p_item text,p_ref text,p_note text)
returns int language plpgsql security definer set search_path='' as $$
declare b int:=public.dt_wallet_open(p_user); part int:=0; debit_day date;
begin
  if b+p_delta<0 then return null; end if;
  if p_delta<0 then
    select least(remaining,-p_delta) into part from public.dt_journey_cards
      where owner=p_user and day=public.dt_journey_day();
    part:=coalesce(part,0);
    if part>0 then update public.dt_journey_cards set remaining=remaining-part
      where owner=p_user and day=public.dt_journey_day(); end if;
  elsif p_kind='refund' and p_item='trinorya' then
    select journey_daily_part,(created_at at time zone 'UTC')::date into part,debit_day
      from public.dt_credit_log where user_id=p_user and kind='trinorya' and ref=p_ref order by id desc limit 1;
    part:=coalesce(part,0);
    if part>0 and debit_day=public.dt_journey_day() then
      update public.dt_journey_cards set remaining=remaining+part where owner=p_user and day=debit_day;
    end if;
  end if;
  b:=b+p_delta;
  update public.dt_wallet set balance=b,updated_at=now() where user_id=p_user;
  insert into public.dt_credit_log(user_id,delta,balance_after,kind,item,ref,note,journey_daily_part)
    values(p_user,p_delta,b,p_kind,p_item,left(p_ref,80),left(p_note,200),part);
  -- A failed turn can release funds after midnight. Record both the refund and its expiry.
  if part>0 and debit_day<public.dt_journey_day() then
    b:=b-part;
    update public.dt_wallet set balance=b,updated_at=now() where user_id=p_user;
    insert into public.dt_credit_log(user_id,delta,balance_after,kind,item,ref,note)
      values(p_user,-part,b,'spend','daily_expiry',p_ref,'Expired daily credits');
  end if;
  return b;
end $$;

-- Request timeout in the edge adapter is 90s. Release orphan holds after ten minutes on the next wallet access.
create or replace function public.dt_journey_release(p_user uuid,p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare r public.dt_journey_requests%rowtype;
begin
  select * into r from public.dt_journey_requests where owner=p_user and id=p_id and state='pending' for update;
  if not found then return; end if;
  if (public.trn_finish(r.usage_id,p_user,0,0,false)->>'ok')::boolean is not true then
    raise exception 'Usage refund failed';
  end if;
  update public.dt_journey_requests set state='failed' where owner=p_user and id=p_id;
end $$;

create or replace function public.dt_journey_reconcile(p_user uuid) returns int
language plpgsql security definer set search_path='' as $$
declare item record; b int;
begin
  perform public.dt_wallet_open(p_user);
  for item in select id from public.dt_journey_requests where owner=p_user and state='pending' and opened < now()-interval '10 minutes' loop
    perform public.dt_journey_release(p_user,item.id);
  end loop;
  select balance into b from public.dt_wallet where user_id=p_user;
  return b;
end $$;

create or replace function public.dt_journey_wallet() returns jsonb
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); d date:=public.dt_journey_day(); w jsonb; c public.dt_journey_cards%rowtype;
begin
  if me is null then return jsonb_build_object('signedIn',false); end if;
  perform public.dt_journey_reconcile(me);
  w:=public.dt_my_wallet();
  select * into c from public.dt_journey_cards where owner=me and day=d;
  return w || jsonb_build_object('day',d,'dailyRemaining',coalesce(c.remaining,0),
    'claim', case when c.card is not null then jsonb_build_object('id',c.card,'dup',c.duplicate,'edition',c.edition,'credits',c.amount) end,
    'dailyCounts', (select coalesce(jsonb_object_agg(card,n),'{}') from (select card,count(*) n from public.dt_journey_cards where owner=me group by card) counts),
    'collected', (select coalesce(jsonb_agg(distinct card),'[]') from public.dt_journey_cards where owner=me),
    'tarotLeft', greatest(0,2-(select count(*) from public.dt_journey_tickets where owner=me and day=d and not paid)));
end $$;

create or replace function public.dt_journey_daily() returns jsonb
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); d date:=public.dt_journey_day(); n int; card_id text; dup boolean; already boolean;
begin
  if me is null then return jsonb_build_object('ok',false,'reason','login'); end if;
  perform public.dt_journey_reconcile(me);
  select card into card_id from public.dt_journey_cards where owner=me and day=d;
  already:=found;
  if not already then
    -- Weighted random selection without excluding duplicates. Each unseen card has three entries.
    with all_ids(id) as (
      select 'MA'||lpad(i::text,2,'0') from generate_series(0,21) i
      union all select suit||lpad(i::text,2,'0') from unnest(array['WA','CU','SW','PE']) suit cross join generate_series(1,14) i
    ), candidates as (
      select id, (exists(select 1 from public.dt_journey_cards c where c.owner=me and c.card=all_ids.id)
        or exists(select 1 from public.dt_credit_log l where l.user_id=me and l.kind='spend' and l.item='deck_artwork' and l.ref=all_ids.id)
        or exists(select 1 from public.dt_identity_assignments a cross join lateral jsonb_array_elements(a.assignment) assigned
          where a.user_id=me and assigned->>'id'=all_ids.id)) as owned from all_ids
    ) select id,owned into card_id,dup from candidates cross join lateral generate_series(1,case when owned then 1 else 3 end) weight
      order by random() limit 1;
    n:=greatest(0,coalesce((public.dt_credit_settings()->>'dailyCard')::int,10));
    -- An older beta claim already funded the wallet. Assign the artwork without paying it twice.
    if exists(select 1 from public.dt_credit_log where user_id=me and kind='daily' and ref=d::text) then n:=0; end if;
    insert into public.dt_journey_cards(owner,day,card,duplicate,amount,remaining) values(me,d,card_id,dup,n,n);
    if n>0 then perform public.dt_change(me,n,'daily','daily_card',d::text,null); end if;
  end if;
  return jsonb_build_object('ok',true,'already',already,'wallet',public.dt_journey_wallet());
end $$;

create or replace function public.dt_journey_purchase(p_item text,p_ref text,p_max int) returns jsonb
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); p int;
begin
  if me is null then return jsonb_build_object('ok',false,'reason','login'); end if;
  perform public.dt_journey_reconcile(me);
  p:=(public.dt_credit_settings()->'prices'->>p_item)::int;
  if p_item not in ('deck_artwork','tarot_session') or p is null or p<0 or p_max is null or p<>p_max then
    return jsonb_build_object('ok',false,'reason','quote_changed'); end if;
  return public.dt_spend(p_item,p_ref);
end $$;

create or replace function public.dt_journey_spend(p_item text,p_ref text,p_max int) returns jsonb
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); b int;
begin
  if me is null then return jsonb_build_object('ok',false,'reason','login'); end if;
  if p_item is distinct from 'deck_artwork' or p_ref is null or p_ref !~ '^(MA(0[0-9]|1[0-9]|2[01])|(WA|CU|SW|PE)(0[1-9]|1[0-4]))$' then
    return jsonb_build_object('ok',false,'reason','item'); end if;
  b:=public.dt_journey_reconcile(me);
  if exists(select 1 from public.dt_journey_cards where owner=me and card=p_ref)
    or exists(select 1 from public.dt_identity_assignments a cross join lateral jsonb_array_elements(a.assignment) assigned
      where a.user_id=me and assigned->>'id'=p_ref) then
    return jsonb_build_object('ok',true,'already',true,'balance',b); end if;
  return public.dt_journey_purchase(p_item,p_ref,p_max);
end $$;

create or replace function public.dt_journey_tarot(p_ticket uuid,p_max int) returns jsonb
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); d date:=public.dt_journey_day(); paid boolean; r jsonb;
begin
  if me is null or p_ticket is null then return jsonb_build_object('ok',false,'reason','login'); end if;
  perform public.dt_journey_reconcile(me);
  if not exists(select 1 from public.dt_journey_tickets where owner=me and id=p_ticket) then
    select count(*)>=2 into paid from public.dt_journey_tickets where owner=me and day=d and not dt_journey_tickets.paid;
    if paid then
      r:=public.dt_journey_purchase('tarot_session',p_ticket::text,p_max);
      if not coalesce((r->>'ok')::boolean,false) then return r; end if;
    elsif p_max is distinct from 0 then return jsonb_build_object('ok',false,'reason','quote_changed'); end if;
    insert into public.dt_journey_tickets(owner,id,day,paid) values(me,p_ticket,d,paid);
  end if;
  return jsonb_build_object('ok',true,'ticket',p_ticket,'wallet',public.dt_journey_wallet());
end $$;

create or replace function public.dt_journey_price(p_user uuid,p_methods text[],p_depth text,p_mode text,p_session text,p_ticket uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s jsonb:=public.trn_settings(); w int; price int; source text:='wallet'; tk public.dt_journey_tickets%rowtype; billed text[];
begin
  if p_user is null then return jsonb_build_object('ok',false,'reason','login'); end if;
  if coalesce(cardinality(p_methods),0)=0 or not p_methods <@ array['western','bazi','thai','vedic','tarot','oracle','lenormand','numerology','fengshui']
    or p_depth is null or p_depth not in ('quick','std','det') or p_mode is null or p_mode not in ('ask','tarot') then
    return jsonb_build_object('ok',false,'reason','scope'); end if;
  if not coalesce((s->>'enabled')::boolean,false) then return jsonb_build_object('ok',false,'reason','off'); end if;
  if public.trn_month_cost() >= coalesce((s->>'monthlyCapSek')::numeric,0) then return jsonb_build_object('ok',false,'reason','cap'); end if;
  select array_agg(distinct case when m in ('oracle','lenormand') then 'tarot' else m end) into billed from unnest(p_methods) m;
  w:=public.dt_journey_reconcile(p_user); price:=public.trn_credit_cost(billed,p_depth);
  if p_ticket is not null then
    select * into tk from public.dt_journey_tickets where owner=p_user and id=p_ticket;
    if not found or p_mode<>'tarot' or p_methods<>array['tarot'] or p_depth<>'std' then return jsonb_build_object('ok',false,'reason','scope'); end if;
    if tk.uses=0 and p_session is null then source:='included_reading';
    elsif tk.uses=1 and tk.session_id=p_session then source:='included_clarification';
    elsif tk.session_id is distinct from p_session then return jsonb_build_object('ok',false,'reason','scope'); end if;
    if source<>'wallet' then
      if exists(select 1 from public.dt_journey_requests where owner=p_user and ticket=p_ticket and state='pending') then
        return jsonb_build_object('ok',false,'reason','pending'); end if;
      price:=0;
    end if;
  end if;
  return jsonb_build_object('ok',true,'cost',price,'source',source,'balance',w,'affordable',w>=price)
    || (select jsonb_build_object('daily_cost',used_daily,'beta_cost',price-used_daily)
        from (select least(price,coalesce((select remaining from public.dt_journey_cards where owner=p_user and day=public.dt_journey_day()),0)) used_daily) parts);
end $$;

create or replace function public.dt_journey_quote(p_methods text[],p_depth text,p_mode text,p_session text,p_ticket uuid)
returns jsonb language sql security definer set search_path='' as $$
 select public.dt_journey_price(auth.uid(),p_methods,p_depth,p_mode,p_session,p_ticket)
$$;

-- Older preview installations had a nine-argument RPC. The production database never exposed it.
drop function if exists public.dt_journey_begin(uuid,uuid,text,text[],text,text,text,uuid,int);
create or replace function public.dt_journey_begin(p_user uuid,p_id uuid,p_fingerprint text,p_methods text[],p_depth text,
  p_mode text,p_session text,p_ticket uuid,p_max int,p_daily int) returns jsonb language plpgsql security definer set search_path='' as $$
declare qr jsonb; r public.dt_journey_requests%rowtype; n int; f int:=0; b int; u bigint; d date:=public.dt_journey_day();
begin
  if p_user is null or p_id is null or p_fingerprint is null or p_max is null or p_max<0 or p_daily is null or p_daily<0 then return jsonb_build_object('ok',false,'reason','consent'); end if;
  b:=public.dt_journey_reconcile(p_user);
  select * into r from public.dt_journey_requests where owner=p_user and id=p_id;
  if found then
    if r.fingerprint<>p_fingerprint then return jsonb_build_object('ok',false,'reason','conflict'); end if;
    if r.state='done' then return jsonb_build_object('ok',true,'replay',r.response); end if;
    return jsonb_build_object('ok',false,'reason',r.state,'session_id',r.provider_session,'turn_id',r.provider_turn,'usage',r.usage_id,'cost',r.cost);
  end if;
  if p_session is not null and exists(select 1 from public.dt_journey_requests where owner=p_user and parent_session=p_session and state='pending') then
    return jsonb_build_object('ok',false,'reason','pending'); end if;
  qr:=public.dt_journey_price(p_user,p_methods,p_depth,p_mode,p_session,p_ticket);
  if not (qr->>'ok')::boolean then return qr; end if;
  n:=(qr->>'cost')::int;
  if n<>p_max or (qr->>'daily_cost')::int<>p_daily then return jsonb_build_object('ok',false,'reason','quote_changed','cost',n); end if;
  if b<n then return jsonb_build_object('ok',false,'reason','credits','balance',b); end if;
  select least(remaining,n) into f from public.dt_journey_cards where owner=p_user and day=d;
  f:=coalesce(f,0);
  insert into public.trn_usage(methods,depth,credits,wallet_credits) values(p_methods,p_depth,n,n) returning id into u;
  if n>0 then b:=public.dt_change(p_user,-n,'trinorya','trinorya',u::text,null); end if;
  insert into public.dt_journey_requests(owner,id,fingerprint,usage_id,day,cost,daily_part,ticket,entitlement,parent_session)
    values(p_user,p_id,p_fingerprint,u,d,n,f,p_ticket,qr->>'source',p_session);
  return jsonb_build_object('ok',true,'usage',u,'cost',n,'balance',b,'source',qr->>'source');
end $$;

-- Record observed provider IDs before waiting for the result, so retries can recover by reading them.
create or replace function public.dt_journey_checkpoint(p_user uuid,p_id uuid,p_session text,p_turn text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if p_session is null or p_session !~ '^sess_[A-Za-z0-9_-]+$' or length(p_session)>200 or length(p_turn)>200 then
    return jsonb_build_object('ok',false); end if;
  update public.dt_journey_requests set provider_session=p_session, provider_turn=coalesce(provider_turn,p_turn)
    where owner=p_user and id=p_id and state='pending' and (parent_session is null or parent_session=p_session)
    and (provider_session is null or provider_session=p_session) and (provider_turn is null or p_turn is null or provider_turn=p_turn);
  return jsonb_build_object('ok',found);
end $$;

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

revoke all on function public.dt_journey_day(),public.dt_journey_purchase(text,text,int), public.dt_journey_release(uuid,uuid),public.dt_journey_reconcile(uuid),
  public.dt_journey_wallet(),public.dt_journey_daily(),public.dt_journey_spend(text,text,int),public.dt_journey_tarot(uuid,int),
  public.dt_journey_price(uuid,text[],text,text,text,uuid),public.dt_journey_quote(text[],text,text,text,uuid),
  public.dt_journey_begin(uuid,uuid,text,text[],text,text,text,uuid,int,int),public.dt_journey_finish(uuid,uuid,jsonb,int,int),public.dt_journey_checkpoint(uuid,uuid,text,text)
  from public, anon, authenticated;
grant execute on function public.dt_journey_wallet(),public.dt_journey_daily(),public.dt_journey_spend(text,text,int),
 public.dt_journey_tarot(uuid,int),public.dt_journey_quote(text[],text,text,text,uuid) to authenticated;
grant execute on function public.dt_journey_begin(uuid,uuid,text,text[],text,text,text,uuid,int,int),
 public.dt_journey_finish(uuid,uuid,jsonb,int,int), public.dt_journey_checkpoint(uuid,uuid,text,text) to service_role;
-- A preview client cannot use the legacy grant or bypass daily-first spending through an old RPC.
revoke execute on function public.dt_claim_daily(date),public.dt_spend(text,text) from public, anon, authenticated;
