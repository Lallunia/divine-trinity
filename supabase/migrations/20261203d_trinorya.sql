-- Trinorya: kundernas assistent på sajten, med riktig AI (OpenAI) via serverfunktionen "trinorya".
-- OpenAI-nyckeln ligger bara som hemlighet i Supabase (OPENAI_API_KEY). Den finns aldrig i databasen eller på sajten.
--
-- Avskiljt från teamet (DT-041): här sparas aldrig frågor, svar eller födelsedata.
-- trn_usage har bara avidentifierad statistik (dag, metoder, djup, tokens, kostnad, status).
-- trn_quota räknar krediter per konto och dag och kan inte läsas av någon via API:t.

create table public.trn_usage (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  methods text[] not null default '{}',
  depth text not null default 'std',
  credits int not null default 0,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  cost_sek numeric(10,4) not null default 0,
  status text not null default 'pending' check (status in ('pending', 'ok', 'error'))
);
create index trn_usage_created on public.trn_usage (created_at);

create table public.trn_quota (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  used int not null default 0,
  primary key (user_id, day)
);

alter table public.trn_usage enable row level security;
alter table public.trn_quota enable row level security;
create policy "ägaren läser" on public.trn_usage for select to authenticated using ((select public.adm_is_owner()));
-- trn_quota: ingen policy, alltså ingen åtkomst via API:t.

-- Standardinställningar. Av från början: Trinorya svarar först när Bow slår på henne i admin.
insert into public.adm_settings (key, value) values ('trinorya', jsonb_build_object(
  'enabled', false,
  'model', 'gpt-6.1-terra',
  'priceInUsd', 0.5,        -- per miljon tokens in
  'priceOutUsd', 2.5,       -- per miljon tokens ut
  'usdSek', 11,
  'monthlyCapSek', 100,
  'dailyCredits', 10,
  'maxOutputTokens', 1200
)) on conflict (key) do nothing;

create function public.trn_settings() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select value from public.adm_settings where key = 'trinorya'), '{}'::jsonb)
$$;

create function public.trn_month_cost() returns numeric
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(cost_sek), 0) from public.trn_usage where created_at >= date_trunc('month', now())
$$;

create function public.trn_credit_cost(p_methods text[], p_depth text) returns int
language sql immutable set search_path = '' as $$
  select greatest(1, coalesce(array_length(p_methods, 1), 0))
       * case p_depth when 'quick' then 1 when 'det' then 3 else 2 end
$$;

-- Serverfunktionen anropar den här innan den frågar OpenAI. Allt kontrolleras på ett ställe:
-- påslagen, månadstak, dagens krediter. Krediterna dras direkt, och lämnas tillbaka om svaret misslyckas.
create function public.trn_begin(p_user uuid, p_methods text[], p_depth text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s jsonb := public.trn_settings();
  allowed text[] := array['western', 'bazi', 'thai', 'vedic', 'tarot', 'numerology', 'fengshui'];
  need int;
  lim int := coalesce((s ->> 'dailyCredits')::int, 10);
  v_used int;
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
  if v_used + need > lim then
    return jsonb_build_object('ok', false, 'reason', 'credits', 'used', v_used, 'limit', lim);
  end if;
  update public.trn_quota q set used = q.used + need where user_id = p_user and day = current_date;
  insert into public.trn_usage (methods, depth, credits) values (p_methods, p_depth, need) returning id into uid;
  return jsonb_build_object('ok', true, 'usage', uid, 'credits', need, 'used', v_used + need, 'limit', lim,
    'model', s ->> 'model', 'maxOutputTokens', coalesce((s ->> 'maxOutputTokens')::int, 1200));
end $$;

-- Efter svaret: tokens och kostnad sparas. Misslyckat svar ger tillbaka krediterna.
create function public.trn_finish(p_usage bigint, p_user uuid, p_in int, p_out int, p_ok boolean) returns jsonb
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
    update public.trn_quota set used = greatest(used - u.credits, 0) where user_id = p_user and day = current_date;
  end if;
  return jsonb_build_object('ok', true, 'costSek', cost);
end $$;

-- För sajten: är Trinorya på, och hur många krediter har jag kvar i dag?
create function public.trn_my_credits() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  s jsonb := public.trn_settings();
  v_used int := 0;
begin
  if auth.uid() is not null then
    select q.used into v_used from public.trn_quota q where q.user_id = auth.uid() and q.day = current_date;
  end if;
  return jsonb_build_object(
    'live', coalesce((s ->> 'enabled')::boolean, false) and public.trn_month_cost() < coalesce((s ->> 'monthlyCapSek')::numeric, 0),
    'used', coalesce(v_used, 0), 'limit', coalesce((s ->> 'dailyCredits')::int, 10));
end $$;

-- För admin: statistik och inställningar (bara ägaren).
create function public.adm_trinorya_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren ser Trinorya-statistiken.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'settings', public.trn_settings(),
    'monthCostSek', public.trn_month_cost(),
    'today', (select jsonb_build_object('questions', count(*) filter (where status = 'ok'), 'errors', count(*) filter (where status = 'error'),
               'costSek', coalesce(sum(cost_sek), 0)) from public.trn_usage where created_at >= current_date),
    'month', (select jsonb_build_object('questions', count(*) filter (where status = 'ok'), 'errors', count(*) filter (where status = 'error'),
               'tokensIn', coalesce(sum(input_tokens), 0), 'tokensOut', coalesce(sum(output_tokens), 0))
               from public.trn_usage where created_at >= date_trunc('month', now())),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d, 'questions', n, 'costSek', c) order by d), '[]')
               from (select created_at::date d, count(*) filter (where status = 'ok') n, sum(cost_sek) c
                       from public.trn_usage where created_at >= current_date - 13 group by 1) x),
    'methods', (select coalesce(jsonb_object_agg(m, n), '{}')
               from (select unnest(methods) m, count(*) n from public.trn_usage
                      where status = 'ok' and created_at >= date_trunc('month', now()) group by 1) y),
    'activeUsersToday', (select count(*) from public.trn_quota where day = current_date and used > 0)
  );
end $$;

create function public.adm_trinorya_set(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s jsonb := public.trn_settings();
  k text;
  ok_keys text[] := array['enabled', 'model', 'priceInUsd', 'priceOutUsd', 'usdSek', 'monthlyCapSek', 'dailyCredits', 'maxOutputTokens'];
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren ändrar Trinorya.' using errcode = '42501'; end if;
  for k in select jsonb_object_keys(p) loop
    if not (k = any (ok_keys)) then raise exception 'Okänd inställning: %', k; end if;
  end loop;
  if p ? 'enabled' and jsonb_typeof(p -> 'enabled') <> 'boolean' then raise exception 'På/av måste vara ja eller nej.'; end if;
  if p ? 'model' and (jsonb_typeof(p -> 'model') <> 'string' or (p ->> 'model') !~ '^[A-Za-z0-9._:-]{2,60}$') then
    raise exception 'Ogiltigt modellnamn.';
  end if;
  if p ? 'monthlyCapSek' and ((p ->> 'monthlyCapSek')::numeric < 0 or (p ->> 'monthlyCapSek')::numeric > 5000) then
    raise exception 'Månadstaket ska vara mellan 0 och 5000 kr.';
  end if;
  if p ? 'dailyCredits' and ((p ->> 'dailyCredits')::int < 0 or (p ->> 'dailyCredits')::int > 200) then
    raise exception 'Krediter per dag ska vara mellan 0 och 200.';
  end if;
  if p ? 'maxOutputTokens' and ((p ->> 'maxOutputTokens')::int < 200 or (p ->> 'maxOutputTokens')::int > 4000) then
    raise exception 'Svarslängden ska vara mellan 200 och 4000 tokens.';
  end if;
  if (p ? 'priceInUsd' and (p ->> 'priceInUsd')::numeric < 0) or (p ? 'priceOutUsd' and (p ->> 'priceOutUsd')::numeric < 0)
     or (p ? 'usdSek' and (p ->> 'usdSek')::numeric <= 0) then
    raise exception 'Priser kan inte vara negativa.';
  end if;
  s := s || p;
  insert into public.adm_settings (key, value) values ('trinorya', s) on conflict (key) do update set value = excluded.value;
  -- Ändringen loggas av adm_audit_row (inställning.ändrad, trinorya).
  return s;
end $$;

revoke execute on function public.trn_settings(), public.trn_month_cost(), public.trn_begin(uuid, text[], text),
  public.trn_finish(bigint, uuid, int, int, boolean), public.trn_my_credits(), public.adm_trinorya_stats(),
  public.adm_trinorya_set(jsonb) from public, anon;
-- Bara serverfunktionen (service role) får dra och lämna tillbaka krediter.
grant execute on function public.trn_begin(uuid, text[], text), public.trn_finish(bigint, uuid, int, int, boolean) to service_role;
grant execute on function public.trn_my_credits(), public.adm_trinorya_stats(), public.adm_trinorya_set(jsonb) to authenticated;
