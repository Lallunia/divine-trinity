-- Projekt som ett samtal: efter Freebuffs svar kan ägaren skriva nästa meddelande
-- (mission.message) och teamet arbetar vidare i samma projekt med hela historiken.
-- Projektet stängs bara när ägaren avslutar det (mission.closed).

create or replace function public.adm_events_validate() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  agents constant text[] := array['freebuff','marketing','research','localization','support','technology','operations'];
  scope text;
begin
  if new.type not in ('mission.created','agent.started','agent.delegated','agent.waiting','agent.source','agent.progress',
                      'agent.completed','agent.failed','agent.cancelled','mission.answer','mission.approved',
                      'mission.change_requested','mission.cancelled','mission.failed','mission.rejected',
                      'mission.message','mission.closed') then
    raise exception 'Okänd händelsetyp: %', new.type;
  end if;
  if new.agent is not null and not (new.agent = any (agents)) then
    raise exception 'Okänd agent: %', new.agent;
  end if;
  if new.type like 'agent.%' and new.agent is null then
    raise exception 'Agenthändelser måste ange agent.';
  end if;
  if new.type = 'agent.delegated' then
    if new.agent <> 'freebuff' then raise exception 'Bara Freebuff delegerar.'; end if;
    if not coalesce(new.data ->> 'to', '') = any (agents[2:7]) then
      raise exception 'Delegering måste gå till en av de sex specialisterna.';
    end if;
  end if;
  if new.type = 'agent.waiting' and new.agent <> 'freebuff' then raise exception 'Bara Freebuff väntar på specialister.'; end if;
  if new.type = 'mission.answer' then
    if new.agent is distinct from 'freebuff' then raise exception 'Bara Freebuff lämnar slutsvaret.'; end if;
    if coalesce(new.data ->> 'content', '') = '' or (new.data ->> 'version') is null then
      raise exception 'Svaret saknar version eller innehåll.';
    end if;
  end if;
  if new.type = 'agent.source' then
    scope := new.data -> 'source' ->> 'scope';
    if scope is null or not scope = any (public.adm_agent_scopes(new.agent)) then
      raise exception '% har inte behörighet till den källan (%).', public.adm_agent_name(new.agent), coalesce(scope, 'okänt område');
    end if;
  end if;
  return new;
end $$;

create or replace function public.adm_mission_status(p_mission uuid, out status text, out latest integer)
language plpgsql stable security definer set search_path = '' as $$
declare t text;
begin
  select e.type into t from public.adm_events e
   where e.mission_id = p_mission and e.visible_at <= now()
     and e.type in ('mission.created','mission.answer','mission.approved','mission.change_requested','mission.cancelled','mission.failed','mission.rejected','mission.message','mission.closed')
   order by e.visible_at desc, e.id desc limit 1;
  status := case
    when t is null then null
    when t = 'mission.answer' then 'awaiting_review'
    when t = 'mission.approved' then 'approved'
    when t = 'mission.cancelled' then 'cancelled'
    when t = 'mission.failed' then 'failed'
    when t = 'mission.rejected' then 'rejected'
    when t = 'mission.closed' then 'closed'
    else 'running' end;
  select max((e.data ->> 'version')::int) into latest from public.adm_events e
   where e.mission_id = p_mission and e.visible_at <= now() and e.type = 'mission.answer';
end $$;

create or replace function public.adm_events_after() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  t text;
begin
  if new.type = 'mission.answer' then
    select m.title into t from public.adm_missions m where m.id = new.mission_id;
    insert into public.adm_inbox (kind, ref_id, title, version, needed, status, visible_at, created_at)
    values ('mission', new.mission_id, t, (new.data ->> 'version')::int,
            format('Godkänn version %s för att spara den, begär ändring, avvisa eller skjut upp.', new.data ->> 'version'),
            'open', new.visible_at, new.visible_at)
    on conflict (ref_id) where kind = 'mission' do update
      set version = excluded.version, needed = excluded.needed, status = 'open', decision = null,
          decided_at = null, note = null, visible_at = excluded.visible_at, created_at = excluded.created_at;
  elsif new.type in ('mission.approved','mission.change_requested','mission.rejected','mission.cancelled','mission.message','mission.closed') then
    update public.adm_inbox i
       set status = 'decided', decided_at = new.visible_at,
           decision = case new.type when 'mission.approved' then 'godkand' when 'mission.change_requested' then 'andring'
                                    when 'mission.rejected' then 'avvisad' when 'mission.message' then 'nytt meddelande'
                                    when 'mission.closed' then 'avslutat' else 'avbruten' end,
           note = nullif(new.data ->> 'note', '')
     where i.kind = 'mission' and i.ref_id = new.mission_id and i.status in ('open', 'deferred') and i.visible_at <= now();
    if new.type = 'mission.cancelled' then
      delete from public.adm_inbox i where i.kind = 'mission' and i.ref_id = new.mission_id and i.visible_at > now();
    end if;
    if new.type = 'mission.approved' and exists (
      select 1 from public.adm_events e where e.mission_id = new.mission_id and e.agent = 'marketing' and e.type = 'agent.started'
    ) then
      insert into public.adm_marketing (title, channel, status, mission_id)
      select m.title, 'Ej vald', 'godkänt utkast', m.id from public.adm_missions m where m.id = new.mission_id
      on conflict (mission_id) do nothing;
    end if;
  end if;
  return null;
end $$;

-- Hela projektets samtal i ordning: uppdraget, Bows meddelanden och ändringar, Freebuffs svar och godkännanden.
create function public.adm_conversation(p_mission uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_array(jsonb_build_object('from', 'bow', 'kind', 'uppdrag', 'text', m.prompt, 'at', m.created_at))
         || coalesce((select jsonb_agg(x.item order by x.id) from (
              select e.id, case e.type
                when 'mission.message' then jsonb_build_object('from', 'bow', 'kind', 'meddelande', 'text', e.data ->> 'text', 'at', e.visible_at)
                when 'mission.change_requested' then jsonb_build_object('from', 'bow', 'kind', 'ändring', 'version', (e.data ->> 'version')::int, 'text', e.data ->> 'note', 'at', e.visible_at)
                when 'mission.answer' then jsonb_build_object('from', 'freebuff', 'kind', 'svar', 'version', (e.data ->> 'version')::int, 'text', e.data ->> 'content', 'at', e.visible_at)
                when 'mission.approved' then jsonb_build_object('from', 'bow', 'kind', 'godkänt', 'version', (e.data ->> 'version')::int, 'at', e.visible_at)
                when 'mission.rejected' then jsonb_build_object('from', 'bow', 'kind', 'avvisat', 'version', (e.data ->> 'version')::int, 'text', e.data ->> 'note', 'at', e.visible_at)
              end as item
              from public.adm_events e
             where e.mission_id = p_mission and e.visible_at <= now()
               and e.type in ('mission.message','mission.change_requested','mission.answer','mission.approved','mission.rejected')) x), '[]')
    from public.adm_missions m where m.id = p_mission
$$;

create or replace function public.adm_runtime_missions(p_token text) returns jsonb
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
    select count(*) + 1 into rounds from public.adm_events e where e.mission_id = m.id and e.type in ('mission.change_requested', 'mission.message');
    select coalesce(e.data ->> 'note', e.data ->> 'text') into note from public.adm_events e
     where e.mission_id = m.id and e.type in ('mission.change_requested', 'mission.message') order by e.id desc limit 1;
    select e.data ->> 'content' into prev from public.adm_events e
     where e.mission_id = m.id and e.type = 'mission.answer' order by e.id desc limit 1;
    out := out || jsonb_build_array(jsonb_build_object(
      'id', m.id, 'title', m.title, 'prompt', m.prompt, 'createdAt', m.created_at,
      'round', rounds, 'nextVersion', coalesce(st.latest, 0) + 1,
      'changeRequest', note, 'previousAnswer', prev,
      'conversation', public.adm_conversation(m.id),
      'sources', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'path', d.path)) from public.adm_plan_docs d where d.id = any (m.source_ids)), '[]'),
      'alreadyStarted', exists (select 1 from public.adm_events e where e.mission_id = m.id and e.type like 'agent.%'
                                 and e.id > coalesce((select max(c.id) from public.adm_events c where c.mission_id = m.id and c.type in ('mission.change_requested', 'mission.message')), 0))));
  end loop;
  return jsonb_build_object(
    'missions', out,
    'paused', coalesce((b ->> 'paused')::boolean, false),
    'budget', jsonb_build_object('monthlySek', b -> 'monthlySek', 'usedSek', public.adm_month_cost(), 'hardStop', b -> 'hardStop'),
    'team', (select jsonb_agg(jsonb_build_object('id', a, 'name', public.adm_agent_name(a), 'scopes', to_jsonb(public.adm_agent_scopes(a))))
               from unnest(array['freebuff','marketing','research','localization','support','technology','operations']) a));
end $$;

-- Ägaren skriver nästa steg i projektet. Går efter ett svar, ett godkännande eller ett avvisat svar.
create function public.adm_send_message(p_mission uuid, p_text text, p_steps jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare s record; t text; m_mode text; b jsonb;
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren kan skriva till Freebuff.' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_text, ''))) = 0 then raise exception 'Skriv vad Freebuff ska göra härnäst.'; end if;
  perform 1 from public.adm_missions m where m.id = p_mission for update;
  select * into s from public.adm_mission_status(p_mission);
  if s.status not in ('awaiting_review', 'approved', 'rejected') then
    raise exception 'Vänta tills Freebuff har svarat innan du skriver nästa steg.';
  end if;
  select m.title, m.mode into t, m_mode from public.adm_missions m where m.id = p_mission;
  if m_mode = 'external' then
    select x.value into b from public.adm_settings x where x.key = 'budget';
    if coalesce((b ->> 'paused')::boolean, false) then raise exception 'AI-körning är pausad. Slå på den igen under Ekonomi.'; end if;
  end if;
  delete from public.adm_events e where e.mission_id = p_mission and e.visible_at > now();
  insert into public.adm_events (mission_id, type, data)
  values (p_mission, 'mission.message', jsonb_build_object('text', left(btrim(p_text), 4000), 'afterVersion', s.latest));
  if m_mode = 'demo' then perform public.adm_schedule(p_mission, p_steps); end if;
  perform public.adm_log('projekt.meddelande', t, jsonb_build_object('text', left(btrim(p_text), 300)));
end $$;

-- Ägaren avslutar projektet. Ett avslutat projekt tar inte emot fler meddelanden.
create function public.adm_close_mission(p_mission uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s record; t text;
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren kan avsluta ett projekt.' using errcode = '42501'; end if;
  perform 1 from public.adm_missions m where m.id = p_mission for update;
  select * into s from public.adm_mission_status(p_mission);
  if s.status in ('running', 'closed', 'cancelled') then raise exception 'Projektet kan inte avslutas medan teamet arbetar.'; end if;
  insert into public.adm_events (mission_id, type) values (p_mission, 'mission.closed');
  select m.title into t from public.adm_missions m where m.id = p_mission;
  perform public.adm_log('projekt.avslutat', t);
end $$;

revoke execute on function public.adm_conversation(uuid), public.adm_send_message(uuid, text, jsonb), public.adm_close_mission(uuid) from public, anon;
grant execute on function public.adm_send_message(uuid, text, jsonb), public.adm_close_mission(uuid) to authenticated;
