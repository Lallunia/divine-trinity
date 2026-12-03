-- Freebuff-appen som verkligt AI-team.
-- Freebuff körs på ägarens Mac och pratar med portalen genom tre funktioner som kräver
-- en hemlig Freebuff-nyckel. Nyckeln skapas av ägaren i portalen och sparas bara som SHA-256.
-- Freebuff får aldrig service role-nyckeln och ser bara det uppdraget och rollerna tillåter.

-- ---------------------------------------------------------------- ägarens inställningar
create or replace function public.adm_audit_row() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r jsonb := to_jsonb(coalesce(new, old));
  o jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else null end;
  act text;
  tgt text := coalesce(r ->> 'title', r ->> 'label', r ->> 'path', r ->> 'key');
  det jsonb := null;
begin
  if auth.uid() is null then return null; end if; -- startdata och systemändringar loggas inte här
  -- Läge och Freebuff-nyckel loggas av sina egna funktioner, utan nyckelns hash.
  if tg_table_name = 'adm_settings' and r ->> 'key' in ('mode', 'runtime') then return null; end if;
  case tg_table_name
    when 'adm_settings' then
      act := case r ->> 'key' when 'budget' then
               case when tg_op = 'UPDATE' and (r -> 'value' ->> 'paused') is distinct from (o -> 'value' ->> 'paused')
                    then case when (r -> 'value' ->> 'paused')::boolean then 'ai.pausad' else 'ai.återupptagen' end
                    else 'budget.ändrad' end
             when 'roles' then 'roll.ändrad' else 'inställning.ändrad' end;
      tgt := case r ->> 'key' when 'budget' then 'Budget' when 'roles' then 'Behörigheter' else r ->> 'key' end;
      det := case when r ->> 'key' = 'owner_email' then null else r -> 'value' end;
    when 'adm_shares' then
      act := case tg_op when 'INSERT' then 'uppdrag.delat' else 'uppdrag.slutade.delas' end;
      select m.title into tgt from public.adm_missions m where m.id = (r ->> 'mission_id')::uuid;
      det := jsonb_build_object('med', (select m.name from public.adm_members m where m.user_id = (r ->> 'user_id')::uuid));
    when 'adm_content' then
      act := case tg_op when 'UPDATE' then 'innehåll.status' when 'INSERT' then 'innehåll.tillagt' else 'innehåll.borttaget' end;
      det := jsonb_build_object('status', r ->> 'status');
    when 'adm_knowledge' then
      act := case tg_op when 'UPDATE' then 'kunskap.ändrad' when 'INSERT' then 'kunskap.tillagd' else 'kunskap.borttagen' end;
      det := jsonb_build_object('status', r ->> 'status');
    when 'adm_marketing' then
      act := case tg_op when 'UPDATE' then 'marknad.ändrad' when 'INSERT' then 'marknad.tillagd' else 'marknad.borttagen' end;
    when 'adm_invites' then
      if tg_op = 'UPDATE' and new.revoked_at is not null and old.revoked_at is null then act := 'inbjudan.återkallad'; else return null; end if;
    when 'adm_inbox' then
      if tg_op = 'UPDATE' and (new.kind <> 'mission' or new.status = 'deferred') and new.status is distinct from old.status then
        act := 'inbox.' || case new.status when 'deferred' then 'defer' else coalesce(new.decision, new.status) end;
        det := case when new.note is not null then jsonb_build_object('note', new.note) end;
      elsif tg_op = 'INSERT' and new.kind <> 'mission' then
        act := 'inbox.nytt';
      else
        return null;
      end if;
    when 'adm_plan_docs' then
      act := case tg_op when 'INSERT' then 'planunderlag.uppladdat' when 'UPDATE' then 'planunderlag.uppdaterat' else 'planunderlag.borttaget' end;
    else
      act := tg_table_name || '.' || lower(tg_op);
  end case;
  perform public.adm_log(act, tgt, det);
  return null;
end $$;

create function public.adm_set_mode(p_mode text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren kan byta läge.' using errcode = '42501'; end if;
  if p_mode not in ('demo', 'external') then raise exception 'Okänt läge.'; end if;
  insert into public.adm_settings (key, value) values ('mode', to_jsonb(p_mode))
  on conflict (key) do update set value = excluded.value;
  perform public.adm_log('läge.ändrat', case p_mode when 'demo' then 'Demoläge' else 'Freebuff-appen' end);
  return p_mode;
end $$;

-- Skapar en ny Freebuff-nyckel (ersätter den gamla). Visas bara en gång.
create function public.adm_create_runtime_token() returns text
language plpgsql security definer set search_path = '' as $$
declare tok text := 'fb_' || replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren kan skapa en Freebuff-nyckel.' using errcode = '42501'; end if;
  insert into public.adm_settings (key, value)
  values ('runtime', jsonb_build_object('hash', encode(sha256(convert_to(tok, 'UTF8')), 'hex'), 'createdAt', now(), 'lastSeen', null))
  on conflict (key) do update set value = excluded.value;
  perform public.adm_log('freebuff.nyckel_skapad', 'Freebuff-anslutning');
  return tok;
end $$;

create function public.adm_revoke_runtime_token() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren kan stänga av Freebuff-nyckeln.' using errcode = '42501'; end if;
  delete from public.adm_settings where key = 'runtime';
  perform public.adm_log('freebuff.nyckel_borttagen', 'Freebuff-anslutning');
end $$;

-- ---------------------------------------------------------------- Freebuffs sida
create function public.adm_runtime_check(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare h text;
begin
  select s.value ->> 'hash' into h from public.adm_settings s where s.key = 'runtime';
  if h is null or p_token is null or h <> encode(sha256(convert_to(p_token, 'UTF8')), 'hex') then
    raise exception 'Ogiltig Freebuff-nyckel. Skapa en ny under Drift & säkerhet i portalen.' using errcode = '28000';
  end if;
  update public.adm_settings set value = jsonb_set(value, '{lastSeen}', to_jsonb(now()))
   where key = 'runtime' and coalesce((value ->> 'lastSeen')::timestamptz, 'epoch') < now() - interval '1 minute';
end $$;

-- Månadens kostnad hittills, från rapporterade steg.
create function public.adm_month_cost() returns numeric
language sql stable security definer set search_path = '' as $$
  select coalesce(sum((e.data ->> 'costSek')::numeric), 0) from public.adm_events e
   where e.created_at >= date_trunc('month', now()) and e.data ? 'costSek'
$$;

-- Uppdrag som väntar på Freebuff: verkligt läge och senaste beslutshändelse är skapat eller ändringsbegäran.
create function public.adm_runtime_missions(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  out jsonb := '[]';
  m record;
  st record;
  note text;
  prev text;
  rounds int;
  b jsonb;
begin
  perform public.adm_runtime_check(p_token);
  select s.value into b from public.adm_settings s where s.key = 'budget';
  for m in select * from public.adm_missions x where x.mode = 'external' order by x.created_at loop
    select * into st from public.adm_mission_status(m.id);
    continue when st.status is distinct from 'running';
    select count(*) + 1 into rounds from public.adm_events e where e.mission_id = m.id and e.type = 'mission.change_requested';
    select e.data ->> 'note' into note from public.adm_events e
     where e.mission_id = m.id and e.type = 'mission.change_requested' order by e.id desc limit 1;
    select e.data ->> 'content' into prev from public.adm_events e
     where e.mission_id = m.id and e.type = 'mission.answer' order by e.id desc limit 1;
    out := out || jsonb_build_array(jsonb_build_object(
      'id', m.id, 'title', m.title, 'prompt', m.prompt, 'createdAt', m.created_at,
      'round', rounds, 'nextVersion', coalesce(st.latest, 0) + 1,
      'changeRequest', note, 'previousAnswer', prev,
      'sources', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'path', d.path)) from public.adm_plan_docs d where d.id = any (m.source_ids)), '[]'),
      'alreadyStarted', exists (select 1 from public.adm_events e where e.mission_id = m.id and e.type like 'agent.%'
                                 and e.id > coalesce((select max(c.id) from public.adm_events c where c.mission_id = m.id and c.type = 'mission.change_requested'), 0))));
  end loop;
  return jsonb_build_object(
    'missions', out,
    'paused', coalesce((b ->> 'paused')::boolean, false),
    'budget', jsonb_build_object('monthlySek', b -> 'monthlySek', 'usedSek', public.adm_month_cost(), 'hardStop', b -> 'hardStop'),
    'team', (select jsonb_agg(jsonb_build_object('id', a, 'name', public.adm_agent_name(a), 'scopes', to_jsonb(public.adm_agent_scopes(a))))
               from unnest(array['freebuff','marketing','research','localization','support','technology','operations']) a));
end $$;

-- Ett planunderlag som hör till uppdraget, bara om rollen får se planunderlag.
create function public.adm_runtime_doc(p_token text, p_mission uuid, p_agent text, p_doc uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare d record;
begin
  perform public.adm_runtime_check(p_token);
  if not 'planunderlag' = any (public.adm_agent_scopes(p_agent)) then
    raise exception '% har inte behörighet till planunderlag.', public.adm_agent_name(p_agent) using errcode = '42501';
  end if;
  select x.path, x.content into d from public.adm_plan_docs x
   join public.adm_missions m on m.id = p_mission and m.mode = 'external' and x.id = any (m.source_ids)
   where x.id = p_doc;
  if d.path is null then raise exception 'Filen hör inte till uppdraget.' using errcode = '42501'; end if;
  return jsonb_build_object('path', d.path, 'scope', 'planunderlag', 'content', d.content);
end $$;

-- Freebuff och specialisterna rapporterar ett steg. Samma regler som i demoläget gäller (adm_events_validate).
create function public.adm_runtime_event(p_token text, p_mission uuid, p_type text, p_agent text, p_data jsonb) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  st record;
  b jsonb;
  id bigint;
  t text;
  d jsonb := coalesce(p_data, '{}');
begin
  perform public.adm_runtime_check(p_token);
  if p_type not like 'agent.%' and p_type not in ('mission.answer', 'mission.failed') then
    raise exception 'Freebuff får inte skicka %.', p_type;
  end if;
  if octet_length(d::text) > 200000 then raise exception 'För mycket data i ett steg.'; end if;
  perform 1 from public.adm_missions m where m.id = p_mission and m.mode = 'external' for update;
  if not found then raise exception 'Uppdraget finns inte eller körs inte av Freebuff-appen.'; end if;
  select * into st from public.adm_mission_status(p_mission);
  -- Efter svaret får Freebuff bara avsluta sitt eget steg.
  if st.status is distinct from 'running' and not (st.status = 'awaiting_review' and p_type = 'agent.completed') then
    raise exception 'Uppdraget väntar inte på Freebuff (status: %).', coalesce(st.status, 'okänd');
  end if;
  if p_type = 'agent.started' then
    select s.value into b from public.adm_settings s where s.key = 'budget';
    if coalesce((b ->> 'paused')::boolean, false) then raise exception 'AI-körning är pausad under Ekonomi.'; end if;
    if coalesce((b ->> 'hardStop')::boolean, true) and public.adm_month_cost() >= coalesce((b ->> 'monthlySek')::numeric, 0) then
      raise exception 'Månadsbudgeten är slut (hårt stopp).';
    end if;
  end if;
  if p_type = 'mission.answer' then
    d := d || jsonb_build_object('version', coalesce(st.latest, 0) + 1);
  end if;
  d := d || jsonb_build_object('runtime', 'freebuff-app');
  insert into public.adm_events (mission_id, type, agent, data)
  values (p_mission, p_type, case when p_type = 'mission.failed' then null else p_agent end, d)
  returning adm_events.id into id;
  if p_type in ('mission.answer', 'mission.failed') then
    select m.title into t from public.adm_missions m where m.id = p_mission;
    insert into public.adm_audit (actor, actor_name, action, target)
    values (null, 'Freebuff', case p_type when 'mission.answer' then 'freebuff.svar' else 'freebuff.fel' end, left(t, 300));
  end if;
  return id;
end $$;

-- ---------------------------------------------------------------- behörigheter
revoke execute on function public.adm_set_mode(text), public.adm_create_runtime_token(), public.adm_revoke_runtime_token(),
  public.adm_runtime_check(text), public.adm_month_cost(), public.adm_runtime_missions(text),
  public.adm_runtime_doc(text, uuid, text, uuid), public.adm_runtime_event(text, uuid, text, text, jsonb) from public, anon;
grant execute on function public.adm_set_mode(text), public.adm_create_runtime_token(), public.adm_revoke_runtime_token()
  to authenticated;
-- Freebuff anropar utan inloggning, med sin nyckel. Nyckeln kontrolleras i varje funktion.
grant execute on function public.adm_runtime_missions(text), public.adm_runtime_doc(text, uuid, text, uuid),
  public.adm_runtime_event(text, uuid, text, text, jsonb) to anon, authenticated;
