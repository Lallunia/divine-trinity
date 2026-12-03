-- Divine Trinity · privat adminportal (Founder Control Center) i Supabase.
-- Sidorna ligger statiskt på sajtens /admin. All behörighet kontrolleras här i
-- databasen med Row Level Security och SECURITY DEFINER-funktioner:
--   * bara ägaren och inbjudna anhöriga (tabellen adm_members) kommer åt något,
--   * anhöriga ser bara uppdrag som delats med dem och kan bara kommentera,
--   * en återkallad person nekas från nästa begäran,
--   * agenternas händelser kontrolleras (bara Freebuff delegerar och lämnar svar,
--     källor måste ligga inom rollens behörigheter),
--   * demoläget schemalägger händelser med visible_at, så statusen tänds och
--     släcks i tur och ordning utan någon egen server.
-- Inga betalda tjänster används. Ägarens e-post sätts separat (inte i git).

-- ---------------------------------------------------------------- tabeller
create table public.adm_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'relative')),
  name text not null check (char_length(name) between 1 and 80),
  email text,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create unique index adm_members_one_owner on public.adm_members (role) where role = 'owner';

create table public.adm_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table public.adm_plan_docs (
  id uuid primary key default gen_random_uuid(),
  path text not null unique check (char_length(path) between 1 and 400),
  dir text,
  content text not null check (octet_length(content) <= 2097152),
  size integer,
  mentions_who_i_am boolean generated always as (content ~* 'who i am') stored,
  modified_at timestamptz,
  uploaded_at timestamptz not null default now()
);

create table public.adm_missions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  prompt text not null check (char_length(prompt) between 5 and 4000),
  source_ids uuid[] not null default '{}',
  source_names text[] not null default '{}',
  mode text not null default 'demo' check (mode in ('demo', 'external')),
  is_sample boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.adm_events (
  id bigint generated always as identity primary key,
  mission_id uuid not null references public.adm_missions(id) on delete cascade,
  type text not null,
  agent text,
  data jsonb not null default '{}',
  visible_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index adm_events_mission on public.adm_events (mission_id, visible_at, id);

create table public.adm_shares (
  mission_id uuid not null references public.adm_missions(id) on delete cascade,
  user_id uuid not null references public.adm_members(user_id) on delete cascade,
  shared_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (mission_id, user_id)
);
create index adm_shares_user on public.adm_shares (user_id);

create table public.adm_comments (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null references public.adm_missions(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author_name text,
  author_role text,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index adm_comments_mission on public.adm_comments (mission_id, created_at);

create table public.adm_approvals (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null references public.adm_missions(id) on delete cascade,
  version integer not null,
  content text not null,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz not null default now()
);
create index adm_approvals_mission on public.adm_approvals (mission_id);

create table public.adm_invites (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  label text not null,
  expires_at timestamptz not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  used_at timestamptz,
  used_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz
);

create table public.adm_inbox (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('mission', 'content', 'knowledge', 'marketing')),
  ref_id uuid not null,
  title text not null,
  version integer,
  preview text,
  work_done jsonb not null default '[]',
  checks jsonb not null default '[]',
  needed text,
  risk text not null default 'låg',
  example boolean not null default false,
  status text not null default 'open' check (status in ('open', 'deferred', 'decided')),
  decision text,
  note text,
  visible_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index adm_inbox_one_per_mission on public.adm_inbox (ref_id) where kind = 'mission';

create table public.adm_audit (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid,
  actor_name text,
  action text not null,
  target text,
  details jsonb
);

create table public.adm_content (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'deck',
  title text not null unique,
  tier text,
  cards integer,
  selection jsonb,
  status text not null default 'vantar_import' check (status in ('vantar_import', 'importerad', 'granskning', 'godkand', 'publicerad', 'avvisad')),
  note text,
  from_site boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.adm_knowledge (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  area text,
  risk text not null default 'låg',
  text text not null,
  prepared_by text,
  reviewed_by text[] not null default '{}',
  status text not null default 'granskning',
  example boolean not null default false,
  versions jsonb not null default '[]',
  note text,
  created_at timestamptz not null default now()
);

create table public.adm_marketing (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  channel text,
  status text,
  example boolean not null default false,
  mission_id uuid unique references public.adm_missions(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- behörighet
create function public.adm_role() returns text
language sql stable security definer set search_path = '' as $$
  select m.role from public.adm_members m where m.user_id = auth.uid() and m.revoked_at is null
$$;

create function public.adm_is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.adm_role() = 'owner', false)
$$;

create function public.adm_can_view(p_mission uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case public.adm_role()
    when 'owner' then true
    when 'relative' then exists (select 1 from public.adm_shares s where s.mission_id = p_mission and s.user_id = auth.uid())
    else false end
$$;

create function public.adm_actor_name() returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select m.name from public.adm_members m where m.user_id = auth.uid()), 'System')
$$;

create function public.adm_log(p_action text, p_target text, p_details jsonb default null) returns void
language sql security definer set search_path = '' as $$
  insert into public.adm_audit (actor, actor_name, action, target, details)
  values (auth.uid(), public.adm_actor_name(), p_action, left(p_target, 300), p_details)
$$;

-- Standardbehörigheter per roll (från planens rolltabell). Ägaren kan ändra dem
-- under Behörigheter; ändringen sparas i adm_settings.roles och gäller direkt.
create function public.adm_agent_scopes(p_agent text) returns text[]
language plpgsql stable security definer set search_path = '' as $$
declare
  defaults constant jsonb := '{
    "freebuff":     ["planunderlag","kunskap","innehall","oversattningar","marknad","ekonomi","teknik","statistik"],
    "marketing":    ["planunderlag","innehall","marknad","oversattningar"],
    "research":     ["planunderlag","kunskap","innehall"],
    "localization": ["oversattningar","kunskap","innehall","marknad"],
    "support":      ["support","kunskap","planunderlag"],
    "technology":   ["teknik","planunderlag","statistik"],
    "operations":   ["ekonomi","planunderlag","statistik"]
  }';
  o jsonb;
begin
  select s.value -> p_agent -> 'scopes' into o from public.adm_settings s where s.key = 'roles';
  return array(select jsonb_array_elements_text(coalesce(o, defaults -> p_agent, '[]')));
end $$;

create function public.adm_agent_name(p_agent text) returns text
language sql immutable set search_path = '' as $$
  select case p_agent
    when 'freebuff' then 'Freebuff' when 'marketing' then 'Marketing & Creative'
    when 'research' then 'Research & Knowledge' when 'localization' then 'Localization'
    when 'support' then 'Customer Support' when 'technology' then 'Technology & Quality'
    when 'operations' then 'Business Operations' else p_agent end
$$;

-- ---------------------------------------------------------------- händelseregler
create function public.adm_events_validate() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  agents constant text[] := array['freebuff','marketing','research','localization','support','technology','operations'];
  scope text;
begin
  if new.type not in ('mission.created','agent.started','agent.delegated','agent.waiting','agent.source','agent.progress',
                      'agent.completed','agent.failed','agent.cancelled','mission.answer','mission.approved',
                      'mission.change_requested','mission.cancelled','mission.failed','mission.rejected') then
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
create trigger adm_events_validate before insert on public.adm_events
  for each row execute function public.adm_events_validate();

-- Director's Inbox och marknadsföringskön följer uppdragens händelser.
create function public.adm_events_after() returns trigger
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
  elsif new.type in ('mission.approved','mission.change_requested','mission.rejected','mission.cancelled') then
    update public.adm_inbox i
       set status = 'decided', decided_at = new.visible_at,
           decision = case new.type when 'mission.approved' then 'godkand' when 'mission.change_requested' then 'andring'
                                    when 'mission.rejected' then 'avvisad' else 'avbruten' end,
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
create trigger adm_events_after after insert on public.adm_events
  for each row execute function public.adm_events_after();

-- Granskningslogg för ändringar som ägaren gör direkt i tabellerna.
create function public.adm_audit_row() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r jsonb := to_jsonb(coalesce(new, old));
  o jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else null end;
  act text;
  tgt text := coalesce(r ->> 'title', r ->> 'label', r ->> 'path', r ->> 'key');
  det jsonb := null;
begin
  if auth.uid() is null then return null; end if; -- startdata och systemändringar loggas inte här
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

create trigger adm_audit after insert or update or delete on public.adm_settings for each row execute function public.adm_audit_row();
create trigger adm_audit after insert or delete on public.adm_shares for each row execute function public.adm_audit_row();
create trigger adm_audit after insert or update or delete on public.adm_content for each row execute function public.adm_audit_row();
create trigger adm_audit after update or delete on public.adm_knowledge for each row execute function public.adm_audit_row();
create trigger adm_audit after update or delete on public.adm_marketing for each row execute function public.adm_audit_row();
create trigger adm_audit after update on public.adm_invites for each row execute function public.adm_audit_row();
create trigger adm_audit after insert or update on public.adm_inbox for each row execute function public.adm_audit_row();
create trigger adm_audit after insert or update or delete on public.adm_plan_docs for each row execute function public.adm_audit_row();

-- Kommentarer får författarens namn från medlemslistan (anhöriga kan inte läsa listan).
create function public.adm_comments_author() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.user_id := auth.uid();
  select m.name, m.role into new.author_name, new.author_role from public.adm_members m where m.user_id = auth.uid();
  new.body := btrim(new.body);
  new.created_at := now();
  return new;
end $$;
create trigger adm_comments_author before insert on public.adm_comments
  for each row execute function public.adm_comments_author();

-- Bara relativa anhöriga som inte är återkallade kan få delningar.
create function public.adm_shares_check() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.adm_members m where m.user_id = new.user_id and m.role = 'relative' and m.revoked_at is null) then
    raise exception 'Kan inte dela med den personen.';
  end if;
  new.shared_by := auth.uid();
  return new;
end $$;
create trigger adm_shares_check before insert on public.adm_shares
  for each row execute function public.adm_shares_check();

-- ---------------------------------------------------------------- uppdrag
create function public.adm_mission_status(p_mission uuid, out status text, out latest integer)
language plpgsql stable security definer set search_path = '' as $$
declare t text;
begin
  select e.type into t from public.adm_events e
   where e.mission_id = p_mission and e.visible_at <= now()
     and e.type in ('mission.created','mission.answer','mission.approved','mission.change_requested','mission.cancelled','mission.failed','mission.rejected')
   order by e.visible_at desc, e.id desc limit 1;
  status := case
    when t is null then null
    when t = 'mission.answer' then 'awaiting_review'
    when t = 'mission.approved' then 'approved'
    when t = 'mission.cancelled' then 'cancelled'
    when t = 'mission.failed' then 'failed'
    when t = 'mission.rejected' then 'rejected'
    else 'running' end;
  select max((e.data ->> 'version')::int) into latest from public.adm_events e
   where e.mission_id = p_mission and e.visible_at <= now() and e.type = 'mission.answer';
end $$;

-- Lägger in agenternas steg med stigande visible_at. Bara agenthändelser och svaret.
create function public.adm_schedule(p_mission uuid, p_steps jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  st jsonb;
  t timestamptz := clock_timestamp();
  n int := 0;
begin
  if jsonb_typeof(p_steps) <> 'array' or jsonb_array_length(p_steps) > 300 then
    raise exception 'Ogiltig stegsekvens.';
  end if;
  for st in select * from jsonb_array_elements(p_steps) loop
    n := n + 1;
    if (st ->> 'type') not like 'agent.%' and (st ->> 'type') <> 'mission.answer' then
      raise exception 'Steg % har en otillåten händelsetyp.', n;
    end if;
    t := t + make_interval(secs => least(greatest(coalesce((st ->> 'wait')::numeric, 0), 0), 60000) / 1000.0);
    insert into public.adm_events (mission_id, type, agent, data, visible_at)
    values (p_mission, st ->> 'type', st ->> 'agent', coalesce(st -> 'data', '{}'), t);
  end loop;
end $$;

create function public.adm_create_mission(p_prompt text, p_title text, p_source_ids uuid[], p_is_sample boolean, p_steps jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  mid uuid;
  b jsonb;
  mode text;
  names text[];
  title text;
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren kan ge Freebuff uppdrag.' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_prompt, ''))) < 5 then raise exception 'Skriv vad Freebuff ska göra.'; end if;
  select coalesce((select s.value #>> '{}' from public.adm_settings s where s.key = 'mode'), 'demo') into mode;
  if mode = 'external' then
    select s.value into b from public.adm_settings s where s.key = 'budget';
    if coalesce((b ->> 'paused')::boolean, false) then raise exception 'Ny kostsam AI-körning är pausad. Slå på den igen under Ekonomi.'; end if;
  end if;
  select coalesce(array_agg(d.id), '{}'), coalesce(array_agg(d.path), '{}') into p_source_ids, names
    from public.adm_plan_docs d where d.id = any (coalesce(p_source_ids, '{}'));
  title := left(coalesce(nullif(btrim(p_title), ''), btrim(regexp_replace(p_prompt, '\s+', ' ', 'g'))), 120);
  insert into public.adm_missions (title, prompt, source_ids, source_names, mode, is_sample, created_by)
  values (title, left(btrim(p_prompt), 4000), p_source_ids, names, mode, coalesce(p_is_sample, false), auth.uid())
  returning id into mid;
  insert into public.adm_events (mission_id, type, agent, data)
  values (mid, 'mission.created', 'freebuff', jsonb_build_object('title', title, 'mode', mode));
  if mode = 'demo' then perform public.adm_schedule(mid, p_steps); end if;
  perform public.adm_log('uppdrag.skapat', title);
  return mid;
end $$;

create function public.adm_approve(p_mission uuid, p_version integer) returns void
language plpgsql security definer set search_path = '' as $$
declare s record; c text; t text;
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren kan godkänna.' using errcode = '42501'; end if;
  perform 1 from public.adm_missions m where m.id = p_mission for update;
  select * into s from public.adm_mission_status(p_mission);
  if s.status is distinct from 'awaiting_review' then raise exception 'Det finns inget svar som väntar på granskning.'; end if;
  if p_version is distinct from s.latest then raise exception 'Den versionen är inte den senaste.'; end if;
  select e.data ->> 'content' into c from public.adm_events e
   where e.mission_id = p_mission and e.type = 'mission.answer' and (e.data ->> 'version')::int = p_version and e.visible_at <= now()
   order by e.id desc limit 1;
  insert into public.adm_approvals (mission_id, version, content, approved_by) values (p_mission, p_version, c, auth.uid());
  insert into public.adm_events (mission_id, type, data) values (p_mission, 'mission.approved', jsonb_build_object('version', p_version));
  select m.title into t from public.adm_missions m where m.id = p_mission;
  perform public.adm_log('uppdrag.godkänt', t, jsonb_build_object('version', p_version));
end $$;

create function public.adm_request_change(p_mission uuid, p_version integer, p_note text, p_steps jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare s record; t text; m_mode text;
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren kan begära ändring.' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_note, ''))) = 0 then raise exception 'Beskriv vilken ändring du vill ha.'; end if;
  perform 1 from public.adm_missions m where m.id = p_mission for update;
  select * into s from public.adm_mission_status(p_mission);
  if s.status is distinct from 'awaiting_review' then raise exception 'Ändring kan bara begäras på ett svar som väntar på granskning.'; end if;
  if p_version is distinct from s.latest then raise exception 'Den versionen är inte den senaste.'; end if;
  delete from public.adm_events e where e.mission_id = p_mission and e.visible_at > now();
  insert into public.adm_events (mission_id, type, data)
  values (p_mission, 'mission.change_requested', jsonb_build_object('version', p_version, 'note', left(btrim(p_note), 2000)));
  select m.title, m.mode into t, m_mode from public.adm_missions m where m.id = p_mission;
  if m_mode = 'demo' then perform public.adm_schedule(p_mission, p_steps); end if;
  perform public.adm_log('uppdrag.ändring', t, jsonb_build_object('note', left(btrim(p_note), 2000)));
end $$;

create function public.adm_reject(p_mission uuid, p_version integer, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare s record; t text;
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren kan avvisa.' using errcode = '42501'; end if;
  perform 1 from public.adm_missions m where m.id = p_mission for update;
  select * into s from public.adm_mission_status(p_mission);
  if s.status is distinct from 'awaiting_review' then raise exception 'Bara ett svar som väntar på granskning kan avvisas.'; end if;
  if p_version is distinct from s.latest then raise exception 'Den versionen är inte den senaste.'; end if;
  delete from public.adm_events e where e.mission_id = p_mission and e.visible_at > now();
  insert into public.adm_events (mission_id, type, data)
  values (p_mission, 'mission.rejected', jsonb_build_object('version', p_version, 'note', left(btrim(coalesce(p_note, '')), 2000)));
  select m.title into t from public.adm_missions m where m.id = p_mission;
  perform public.adm_log('uppdrag.avvisat', t, jsonb_build_object('version', p_version));
end $$;

create function public.adm_cancel(p_mission uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s record; t text;
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren kan avbryta.' using errcode = '42501'; end if;
  perform 1 from public.adm_missions m where m.id = p_mission for update;
  select * into s from public.adm_mission_status(p_mission);
  if s.status is distinct from 'running' then raise exception 'Uppdraget är inte igång.'; end if;
  delete from public.adm_events e where e.mission_id = p_mission and e.visible_at > now();
  insert into public.adm_events (mission_id, type) values (p_mission, 'mission.cancelled');
  select m.title into t from public.adm_missions m where m.id = p_mission;
  perform public.adm_log('uppdrag.avbrutet', t);
end $$;

-- ---------------------------------------------------------------- åtkomst
-- Ägaren: första kontot med den e-post som står i adm_settings.owner_email och
-- som är bekräftad. Det finns bara en ägare (unikt index).
create function public.adm_claim_owner() returns text
language plpgsql security definer set search_path = '' as $$
declare
  want text;
  u record;
begin
  if auth.uid() is null then return null; end if;
  if exists (select 1 from public.adm_members m where m.user_id = auth.uid()) then return public.adm_role(); end if;
  if exists (select 1 from public.adm_members m where m.role = 'owner') then return null; end if;
  select lower(s.value #>> '{}') into want from public.adm_settings s where s.key = 'owner_email';
  select x.email, x.email_confirmed_at, x.raw_user_meta_data into u from auth.users x where x.id = auth.uid();
  if want is null or lower(u.email) <> want or u.email_confirmed_at is null then return null; end if;
  insert into public.adm_members (user_id, role, name, email)
  values (auth.uid(), 'owner', coalesce(nullif(u.raw_user_meta_data ->> 'display_name', ''), split_part(u.email, '@', 1)), u.email);
  perform public.adm_log('ägare.skapad', u.email);
  return 'owner';
end $$;

create function public.adm_create_invite(p_label text, p_hours integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  tok text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  hrs int := case when p_hours in (24, 72, 168) then p_hours else 72 end;
  lbl text := left(coalesce(nullif(btrim(p_label), ''), 'Anhörig'), 80);
  r public.adm_invites;
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren kan bjuda in.' using errcode = '42501'; end if;
  insert into public.adm_invites (token_hash, label, expires_at, created_by)
  values (encode(sha256(convert_to(tok, 'UTF8')), 'hex'), lbl, now() + make_interval(hours => hrs), auth.uid())
  returning * into r;
  perform public.adm_log('inbjudan.skapad', lbl, jsonb_build_object('gällerTill', r.expires_at));
  return jsonb_build_object('id', r.id, 'label', r.label, 'expiresAt', r.expires_at, 'token', tok);
end $$;

create function public.adm_check_invite(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('label', i.label, 'expiresAt', i.expires_at)
    from public.adm_invites i
   where i.token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
     and i.used_at is null and i.revoked_at is null and i.expires_at > now()
$$;

create function public.adm_accept_invite(p_token text, p_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  i public.adm_invites;
  em text;
  nm text;
begin
  if auth.uid() is null then raise exception 'Logga in eller skapa ett konto först.'; end if;
  select * into i from public.adm_invites x
   where x.token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex') for update;
  if i.id is null or i.used_at is not null or i.revoked_at is not null or i.expires_at <= now() then
    raise exception 'Inbjudan är ogiltig, redan använd, återkallad eller har gått ut.';
  end if;
  if exists (select 1 from public.adm_members m where m.user_id = auth.uid() and m.role = 'owner') then
    raise exception 'Du är redan ägare.';
  end if;
  select u.email into em from auth.users u where u.id = auth.uid();
  nm := left(coalesce(nullif(btrim(p_name), ''), split_part(em, '@', 1)), 80);
  insert into public.adm_members (user_id, role, name, email) values (auth.uid(), 'relative', nm, em)
  on conflict (user_id) do update set revoked_at = null, name = excluded.name;
  update public.adm_invites set used_at = now(), used_by = auth.uid() where id = i.id;
  perform public.adm_log('inbjudan.använd', nm);
  return 'relative';
end $$;

create function public.adm_revoke_member(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare nm text;
begin
  if not public.adm_is_owner() then raise exception 'Bara ägaren hanterar åtkomst.' using errcode = '42501'; end if;
  update public.adm_members set revoked_at = now()
   where user_id = p_user and role = 'relative' and revoked_at is null returning name into nm;
  if nm is null then raise exception 'Kunde inte återkalla åtkomsten.'; end if;
  delete from public.adm_shares s where s.user_id = p_user;
  perform public.adm_log('åtkomst.återkallad', nm);
end $$;

-- ---------------------------------------------------------------- RLS
alter table public.adm_members enable row level security;
alter table public.adm_settings enable row level security;
alter table public.adm_plan_docs enable row level security;
alter table public.adm_missions enable row level security;
alter table public.adm_events enable row level security;
alter table public.adm_shares enable row level security;
alter table public.adm_comments enable row level security;
alter table public.adm_approvals enable row level security;
alter table public.adm_invites enable row level security;
alter table public.adm_inbox enable row level security;
alter table public.adm_audit enable row level security;
alter table public.adm_content enable row level security;
alter table public.adm_knowledge enable row level security;
alter table public.adm_marketing enable row level security;

create policy "egen rad eller ägaren" on public.adm_members for select to authenticated
  using (user_id = (select auth.uid()) or (select public.adm_is_owner()));

create policy "ägaren läser" on public.adm_settings for select to authenticated using ((select public.adm_is_owner()));
create policy "ägaren ändrar" on public.adm_settings for update to authenticated
  using ((select public.adm_is_owner())) with check ((select public.adm_is_owner()) and key in ('budget', 'roles'));
create policy "ägaren lägger till" on public.adm_settings for insert to authenticated
  with check ((select public.adm_is_owner()) and key in ('budget', 'roles'));

create policy "ägaren" on public.adm_plan_docs for all to authenticated
  using ((select public.adm_is_owner())) with check ((select public.adm_is_owner()));

create policy "ägaren eller delat" on public.adm_missions for select to authenticated using (public.adm_can_view(id));
create policy "synliga händelser" on public.adm_events for select to authenticated
  using (visible_at <= now() and public.adm_can_view(mission_id));
create policy "läs om delat" on public.adm_comments for select to authenticated using (public.adm_can_view(mission_id));
create policy "kommentera om delat" on public.adm_comments for insert to authenticated
  with check (public.adm_can_view(mission_id));
create policy "läs om delat" on public.adm_approvals for select to authenticated using (public.adm_can_view(mission_id));

create policy "ägaren läser" on public.adm_shares for select to authenticated using ((select public.adm_is_owner()));
create policy "ägaren delar" on public.adm_shares for insert to authenticated with check ((select public.adm_is_owner()));
create policy "ägaren slutar dela" on public.adm_shares for delete to authenticated using ((select public.adm_is_owner()));

create policy "ägaren läser" on public.adm_invites for select to authenticated using ((select public.adm_is_owner()));
create policy "ägaren återkallar" on public.adm_invites for update to authenticated
  using ((select public.adm_is_owner())) with check ((select public.adm_is_owner()));

create policy "ägaren läser synliga" on public.adm_inbox for select to authenticated
  using ((select public.adm_is_owner()) and visible_at <= now());
create policy "ägaren lägger till" on public.adm_inbox for insert to authenticated
  with check ((select public.adm_is_owner()) and kind <> 'mission');
create policy "ägaren beslutar" on public.adm_inbox for update to authenticated
  using ((select public.adm_is_owner()) and visible_at <= now()) with check ((select public.adm_is_owner()));

create policy "ägaren läser" on public.adm_audit for select to authenticated using ((select public.adm_is_owner()));

create policy "ägaren" on public.adm_content for all to authenticated
  using ((select public.adm_is_owner())) with check ((select public.adm_is_owner()));
create policy "ägaren" on public.adm_knowledge for all to authenticated
  using ((select public.adm_is_owner())) with check ((select public.adm_is_owner()));
create policy "ägaren" on public.adm_marketing for all to authenticated
  using ((select public.adm_is_owner())) with check ((select public.adm_is_owner()));

-- Besökare utan konto når ingenting här.
revoke all on public.adm_members, public.adm_settings, public.adm_plan_docs, public.adm_missions, public.adm_events,
  public.adm_shares, public.adm_comments, public.adm_approvals, public.adm_invites, public.adm_inbox, public.adm_audit,
  public.adm_content, public.adm_knowledge, public.adm_marketing from anon;

-- Funktioner: bara inloggade får anropa (behörigheten kontrolleras inuti).
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'adm\_%' loop
    execute format('revoke execute on function %s from public, anon', f.sig);
  end loop;
end $$;
grant execute on function public.adm_role(), public.adm_is_owner(), public.adm_can_view(uuid),
  public.adm_mission_status(uuid), public.adm_agent_scopes(text),
  public.adm_create_mission(text, text, uuid[], boolean, jsonb), public.adm_approve(uuid, integer),
  public.adm_request_change(uuid, integer, text, jsonb), public.adm_reject(uuid, integer, text), public.adm_cancel(uuid),
  public.adm_claim_owner(), public.adm_create_invite(text, integer), public.adm_check_invite(text),
  public.adm_accept_invite(text, text), public.adm_revoke_member(uuid) to authenticated;
-- Inbjudningssidan får kontrollera en länk innan personen har ett konto.
grant execute on function public.adm_check_invite(text) to anon;
revoke execute on function public.adm_log(text, text, jsonb), public.adm_schedule(uuid, jsonb), public.adm_actor_name()
  from authenticated;

-- ---------------------------------------------------------------- startdata
insert into public.adm_settings (key, value) values
  ('mode', '"demo"'),
  ('budget', '{"monthlySek":150,"hardStop":true,"warnAt":0.8,"paused":false}'),
  ('roles', '{}');

insert into public.adm_content (title, status, note) values
  ('Astral Whisper', 'vantar_import', 'Kommer senare enligt planen (01_Senaste_krav_for_Claude.md, rad 17).'),
  ('Common', 'vantar_import', 'Kommer senare enligt planen (01_Senaste_krav_for_Claude.md, rad 17).');

with k as (
  insert into public.adm_knowledge (title, area, risk, text, prepared_by, reviewed_by, status, example, versions)
  select v.title, v.area, v.risk, v.text, 'research', array['localization','technology'], 'granskning', true,
         jsonb_build_array(jsonb_build_object('v', 1, 'text', v.text, 'at', now()))
  from (values
    ('Förtydliga svensk text för The Fool', 'Tarot', 'låg', 'Kortare och varmare formulering av kortets grundbetydelse.'),
    ('Ny läggning: Tre tidslinjer', 'Metod', 'hög', 'Ny metod. Kräver ditt godkännande enligt INT-22 innan den används.'),
    ('Enhetlig thailändsk term för ”Major Arcana”', 'Lokalisering', 'medel', 'Terminologiförslag från Localization, granskat av Technology & Quality.')
  ) as v(title, area, risk, text)
  returning *
)
insert into public.adm_inbox (kind, ref_id, title, preview, work_done, checks, needed, risk, example)
select 'knowledge', k.id, 'Kunskap: ' || k.title, k.text,
       '["Research & Knowledge förberedde", "Localization och Technology & Quality granskade"]',
       jsonb_build_array(jsonb_build_object('label', 'Exempeldata', 'ok', null),
                         jsonb_build_object('label', 'Risknivå: ' || k.risk, 'ok', k.risk <> 'hög')),
       case when k.risk = 'hög' then 'Ny metod: kräver ditt beslut.' else 'Godkänn för att publicera i kunskapsbasen.' end,
       k.risk, true
from k;

insert into public.adm_marketing (title, channel, status, example) values
  ('Instagram: Celestial Genesis – The Fool', 'Instagram (organiskt)', 'utkast', true),
  ('Nyhetsbrev: Daily Card', 'Nyhetsbrev', 'granskning', true);
