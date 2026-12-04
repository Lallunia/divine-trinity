-- Divine Trinity · beta-krediter utan betalning.
-- Varje inloggad kund får startkrediter första gången sajten frågar efter saldot (dt_my_wallet).
-- Krediter tjänas på dagens kort och spenderas på premiumsaker (låsa upp en kortbild, extra tarotläsning,
-- Trinorya när dagens gratiskrediter är slut). Ägaren kan ge krediter i adminportalen.
-- Inga betalningar finns: knappen "Köp krediter" visar "Kommer snart".
--
-- Säkerhet: kunder kan bara LÄSA sitt eget saldo och sin egen historik. Alla ändringar sker i funktionerna
-- här nedanför, som själva kontrollerar priser och regler. Priserna ligger i adm_settings ('credits').
-- Trinorya-delen ändrar trn_begin/trn_finish: dagens gratiskrediter används först, sedan saldot.
-- Bara konton som redan har en plånbok påverkas, så inget ändras för någon förrän den nya sajten är publicerad.

create table if not exists public.dt_wallet (
  user_id uuid primary key references auth.users (id) on delete cascade,
  balance int not null default 0 check (balance >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.dt_credit_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  delta int not null,
  balance_after int not null,
  kind text not null check (kind in ('start', 'daily', 'spend', 'grant', 'trinorya', 'refund')),
  item text,
  ref text,
  note text
);
create index if not exists dt_credit_log_user on public.dt_credit_log (user_id, created_at desc);
create index if not exists dt_credit_log_created on public.dt_credit_log (created_at);
-- Ett dagens kort per kalenderdag, och samma köp (t.ex. samma kortbild) dras bara en gång.
create unique index if not exists dt_credit_log_daily on public.dt_credit_log (user_id, ref) where kind = 'daily';
create unique index if not exists dt_credit_log_spend on public.dt_credit_log (user_id, item, ref) where kind = 'spend';

alter table public.dt_wallet enable row level security;
alter table public.dt_credit_log enable row level security;
drop policy if exists "egen plånbok" on public.dt_wallet;
create policy "egen plånbok" on public.dt_wallet for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "egen historik" on public.dt_credit_log;
create policy "egen historik" on public.dt_credit_log for select to authenticated using (user_id = (select auth.uid()));
-- Inga insert/update/delete-policyer: bara funktionerna nedan ändrar saldon.

alter table public.trn_usage add column if not exists wallet_credits int not null default 0;

insert into public.adm_settings (key, value) values ('credits', jsonb_build_object(
  'startCredits', 100,   -- beta-startkrediter per nytt konto
  'dailyCard', 10,       -- krediter för dagens kort
  'prices', jsonb_build_object('deck_artwork', 40, 'tarot_session', 5)
)) on conflict (key) do nothing;

create or replace function public.dt_credit_settings() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select value from public.adm_settings where key = 'credits'), '{}'::jsonb)
$$;

-- Skapar plånboken med startkrediter om den saknas. Låser raden och returnerar saldot.
create or replace function public.dt_wallet_open(p_user uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare
  st int := greatest(0, coalesce((public.dt_credit_settings() ->> 'startCredits')::int, 100));
  b int;
begin
  insert into public.dt_wallet (user_id, balance) values (p_user, st) on conflict do nothing;
  if found and st > 0 then
    insert into public.dt_credit_log (user_id, delta, balance_after, kind, note) values (p_user, st, st, 'start', 'Beta-startkrediter');
  end if;
  select w.balance into b from public.dt_wallet w where w.user_id = p_user for update;
  return b;
end $$;

-- Ändrar saldot och skriver historiken. Returnerar nytt saldo, eller null om saldot inte räcker.
create or replace function public.dt_change(p_user uuid, p_delta int, p_kind text, p_item text, p_ref text, p_note text) returns int
language plpgsql security definer set search_path = '' as $$
declare
  b int := public.dt_wallet_open(p_user);
begin
  if b + p_delta < 0 then return null; end if;
  update public.dt_wallet set balance = b + p_delta, updated_at = now() where user_id = p_user;
  insert into public.dt_credit_log (user_id, delta, balance_after, kind, item, ref, note)
    values (p_user, p_delta, b + p_delta, p_kind, p_item, left(p_ref, 80), left(p_note, 200));
  return b + p_delta;
end $$;

-- För sajten: mitt saldo, priser, dagens kort, upplåsta kortbilder och senaste historiken.
create or replace function public.dt_my_wallet() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  s jsonb := public.dt_credit_settings();
  b int;
begin
  if me is null then return jsonb_build_object('signedIn', false); end if;
  b := public.dt_wallet_open(me);
  return jsonb_build_object(
    'signedIn', true, 'balance', b,
    'startCredits', coalesce((s ->> 'startCredits')::int, 100),
    'dailyCard', coalesce((s ->> 'dailyCard')::int, 10),
    'prices', coalesce(s -> 'prices', '{}'::jsonb),
    'lastDaily', (select max(l.ref) from public.dt_credit_log l where l.user_id = me and l.kind = 'daily'),
    'unlocks', (select coalesce(jsonb_agg(l.ref order by l.created_at), '[]') from public.dt_credit_log l
                 where l.user_id = me and l.kind = 'spend' and l.item = 'deck_artwork'),
    'history', (select coalesce(jsonb_agg(jsonb_build_object('at', x.created_at, 'delta', x.delta, 'balance', x.balance_after,
                   'kind', x.kind, 'item', x.item, 'ref', x.ref, 'note', x.note) order by x.created_at desc), '[]')
                 from (select * from public.dt_credit_log l where l.user_id = me order by l.created_at desc limit 30) x)
  );
end $$;

-- Dagens kort: krediter en gång per kalenderdag (kundens egen dag, inom ett dygn från serverns datum).
-- Dagarna måste komma i ordning, så ingen kan hämta samma dag två gånger genom att byta tidszon.
create or replace function public.dt_claim_daily(p_day date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  n int := greatest(0, coalesce((public.dt_credit_settings() ->> 'dailyCard')::int, 10));
  last text;
  b int;
begin
  if me is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  if p_day is null or p_day < current_date - 1 or p_day > current_date + 1 then
    return jsonb_build_object('ok', false, 'reason', 'day');
  end if;
  b := public.dt_wallet_open(me);
  select max(l.ref) into last from public.dt_credit_log l where l.user_id = me and l.kind = 'daily';
  if last is not null and last >= p_day::text then
    return jsonb_build_object('ok', true, 'already', true, 'balance', b);
  end if;
  b := public.dt_change(me, n, 'daily', 'daily_card', p_day::text, null);
  return jsonb_build_object('ok', true, 'balance', b, 'credits', n);
end $$;

-- Spendera krediter på något i prislistan. Samma köp (item + ref) dras bara en gång.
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
  b := public.dt_wallet_open(me);
  if exists (select 1 from public.dt_credit_log l where l.user_id = me and l.kind = 'spend' and l.item = p_item and l.ref = p_ref) then
    return jsonb_build_object('ok', true, 'already', true, 'balance', b);
  end if;
  nb := public.dt_change(me, -price, 'spend', p_item, p_ref, null);
  if nb is null then return jsonb_build_object('ok', false, 'reason', 'credits', 'price', price, 'balance', b); end if;
  return jsonb_build_object('ok', true, 'balance', nb, 'price', price);
end $$;

-- Trinorya: dagens gratiskrediter först, sedan beta-saldot (bara om kunden redan har en plånbok).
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

-- Misslyckat svar: gratiskrediterna och eventuella beta-krediter lämnas tillbaka.
create or replace function public.trn_finish(p_usage bigint, p_user uuid, p_in int, p_out int, p_ok boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s jsonb := public.trn_settings();
  u record;
  cost numeric;
begin
  select * into u from public.trn_usage where id = p_usage and status = 'pending' for update;
  if not found then return jsonb_build_object('ok', false); end if;
  cost := (greatest(coalesce(p_in, 0), 0) * coalesce((s ->> 'priceInUsd')::numeric, 0)
         + greatest(coalesce(p_out, 0), 0) * coalesce((s ->> 'priceOutUsd')::numeric, 0)) / 1000000
         * coalesce((s ->> 'usdSek')::numeric, 11);
  update public.trn_usage set input_tokens = greatest(coalesce(p_in, 0), 0), output_tokens = greatest(coalesce(p_out, 0), 0),
    cost_sek = cost, status = case when p_ok then 'ok' else 'error' end where id = p_usage;
  if not p_ok then
    update public.trn_quota set used = greatest(used - (u.credits - u.wallet_credits), 0) where user_id = p_user and day = current_date;
    if u.wallet_credits > 0 and p_user is not null then
      perform public.dt_change(p_user, u.wallet_credits, 'refund', 'trinorya', p_usage::text, 'Trinorya kunde inte svara');
    end if;
  end if;
  return jsonb_build_object('ok', true, 'costSek', cost);
end $$;

-- För sajten: Trinorya-status, nu även med beta-saldot (utan att skapa någon plånbok).
create or replace function public.trn_my_credits() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  s jsonb := public.trn_settings();
  v_used int := 0;
  bal int;
begin
  if auth.uid() is not null then
    select q.used into v_used from public.trn_quota q where q.user_id = auth.uid() and q.day = current_date;
    select w.balance into bal from public.dt_wallet w where w.user_id = auth.uid();
  end if;
  return jsonb_build_object(
    'live', coalesce((s ->> 'enabled')::boolean, false) and public.trn_month_cost() < coalesce((s ->> 'monthlyCapSek')::numeric, 0),
    'used', coalesce(v_used, 0), 'limit', coalesce((s ->> 'dailyCredits')::int, 10), 'wallet', bal);
end $$;

-- ---------- Admin (bara ägaren) ----------
create or replace function public.adm_credit_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren ser krediterna.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'settings', public.dt_credit_settings(),
    'wallets', (select count(*) from public.dt_wallet),
    'totalBalance', (select coalesce(sum(balance), 0) from public.dt_wallet),
    'month', (select jsonb_build_object(
               'earned', coalesce(sum(delta) filter (where kind in ('start', 'daily')), 0),
               'granted', coalesce(sum(delta) filter (where kind = 'grant'), 0),
               'spent', coalesce(-sum(delta) filter (where kind in ('spend', 'trinorya')), 0) - coalesce(sum(delta) filter (where kind = 'refund'), 0))
             from public.dt_credit_log where created_at >= date_trunc('month', now())),
    'items', (select coalesce(jsonb_object_agg(item, n), '{}') from (select item, count(*) n from public.dt_credit_log
               where kind in ('spend', 'trinorya') and created_at >= date_trunc('month', now()) group by item) i),
    'recent', (select coalesce(jsonb_agg(jsonb_build_object('at', x.created_at, 'email', x.email, 'delta', x.delta, 'balance', x.balance_after,
                 'kind', x.kind, 'item', x.item, 'note', x.note) order by x.created_at desc), '[]')
               from (select l.*, u.email from public.dt_credit_log l join auth.users u on u.id = l.user_id
                      where l.kind in ('grant', 'spend', 'trinorya', 'refund') order by l.created_at desc limit 25) x)
  );
end $$;

create or replace function public.adm_credit_grant(p_email text, p_amount int, p_note text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  u uuid;
  b int;
  d int;
  nb int;
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren kan ge krediter.' using errcode = '42501'; end if;
  if p_amount is null or p_amount = 0 or p_amount < -10000 or p_amount > 10000 then
    raise exception 'Antalet ska vara mellan -10000 och 10000 (inte 0).';
  end if;
  select id into u from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if u is null then raise exception 'Hittar inget konto med den e-postadressen.'; end if;
  b := public.dt_wallet_open(u);
  d := greatest(p_amount, -b); -- saldot kan aldrig bli minus
  nb := public.dt_change(u, d, 'grant', 'admin', null, coalesce(nullif(trim(p_note), ''), case when d > 0 then 'Gåva från Divine Trinity' else 'Justering' end));
  perform public.adm_log('krediter.givna', regexp_replace(lower(trim(p_email)), '^(.{2}).*(@.*)$', '\1***\2'), jsonb_build_object('antal', d));
  return jsonb_build_object('ok', true, 'balance', nb, 'delta', d);
end $$;

create or replace function public.adm_credit_set(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s jsonb := public.dt_credit_settings();
  k text;
  v text;
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren ändrar krediterna.' using errcode = '42501'; end if;
  for k in select jsonb_object_keys(p) loop
    if not (k = any (array['startCredits', 'dailyCard', 'prices'])) then raise exception 'Okänd inställning: %', k; end if;
  end loop;
  if p ? 'startCredits' and ((p ->> 'startCredits')::int < 0 or (p ->> 'startCredits')::int > 1000) then
    raise exception 'Startkrediter ska vara mellan 0 och 1000.';
  end if;
  if p ? 'dailyCard' and ((p ->> 'dailyCard')::int < 0 or (p ->> 'dailyCard')::int > 200) then
    raise exception 'Krediter för dagens kort ska vara mellan 0 och 200.';
  end if;
  if p ? 'prices' then
    if jsonb_typeof(p -> 'prices') <> 'object' then raise exception 'Ogiltig prislista.'; end if;
    for k, v in select * from jsonb_each_text(p -> 'prices') loop
      if not (k = any (array['deck_artwork', 'tarot_session'])) then raise exception 'Okänt pris: %', k; end if;
      if v !~ '^\d+$' or v::int > 1000 then raise exception 'Priser ska vara mellan 0 och 1000 krediter.'; end if;
    end loop;
    p := jsonb_set(p, '{prices}', coalesce(s -> 'prices', '{}'::jsonb) || (p -> 'prices'));
  end if;
  s := s || p;
  insert into public.adm_settings (key, value) values ('credits', s) on conflict (key) do update set value = excluded.value;
  return s;
end $$;

revoke execute on function public.dt_credit_settings(), public.dt_wallet_open(uuid), public.dt_change(uuid, int, text, text, text, text),
  public.dt_my_wallet(), public.dt_claim_daily(date), public.dt_spend(text, text),
  public.adm_credit_overview(), public.adm_credit_grant(text, int, text), public.adm_credit_set(jsonb) from public, anon;
revoke execute on function public.dt_wallet_open(uuid), public.dt_change(uuid, int, text, text, text, text) from authenticated;
grant execute on function public.dt_my_wallet(), public.dt_claim_daily(date), public.dt_spend(text, text),
  public.adm_credit_overview(), public.adm_credit_grant(text, int, text), public.adm_credit_set(jsonb) to authenticated;
-- create or replace behåller trn_*-funktionernas tidigare behörigheter (bara service_role får trn_begin/trn_finish).
