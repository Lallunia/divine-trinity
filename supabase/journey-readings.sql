-- Applied to the isolated journey preview. Successful settlement writes exactly one immutable turn.
create table if not exists public.trn_reading_turns (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id text not null,
  turn_id text not null,
  request_id uuid not null,
  created_at timestamptz not null default now(),
  question text not null,
  methods text[] not null,
  mode text not null,
  depth text not null,
  edition text not null,
  spread text not null,
  tarot_ticket uuid,
  draw jsonb not null,
  reply jsonb not null,
  used_profile boolean not null,
  cost integer not null check (cost >= 0),
  unique (user_id, request_id),
  unique (user_id, session_id, turn_id)
);
create index if not exists trn_reading_sessions on public.trn_reading_turns (user_id, session_id, id);
alter table public.trn_reading_turns enable row level security;
revoke all on public.trn_reading_turns from public, anon, authenticated;
grant select on public.trn_reading_turns to authenticated;
drop policy if exists trn_reading_owner on public.trn_reading_turns;
create policy trn_reading_owner on public.trn_reading_turns for select to authenticated
using (user_id = (select auth.uid()));

create or replace function public.trn_save_reading_turn(p_user uuid, p_record jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.trn_reading_turns
    (user_id, session_id, turn_id, request_id, question, methods, mode, depth, edition,
     spread, tarot_ticket, draw, reply, used_profile, cost)
  values
    (p_user, p_record->>'session_id', p_record#>>'{response,trace,turn_id}', (p_record->>'request_id')::uuid,
     p_record->>'q', array(select jsonb_array_elements_text(p_record->'methods')),
     p_record->>'mode', p_record->>'depth', coalesce(p_record->>'deck',''), coalesce(p_record->>'spread',''),
     (p_record->>'tarot_ticket')::uuid, coalesce(p_record#>'{response,draw}','[]'::jsonb),
     p_record#>'{response,answer}', coalesce((p_record#>>'{response,usedProfile}')::boolean, false),
     coalesce((p_record->>'cost')::integer, (p_record#>>'{response,receipt,cost}')::integer))
  on conflict (user_id, request_id) do nothing;
$$;
revoke all on function public.trn_save_reading_turn(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.trn_save_reading_turn(uuid,jsonb) to service_role;

-- Read only session titles for the sidebar. The first question names the session.
create or replace function public.trn_reading_history(p_offset integer default 0)
returns table(session_id text, question text, methods text[], latest bigint)
language sql stable security invoker set search_path = '' as $$
  select first_turn.session_id, first_turn.question, first_turn.methods, first_turn.latest
  from (
    select distinct on (r.session_id) r.session_id, r.question, r.methods,
      max(r.id) over (partition by r.session_id) as latest
    from public.trn_reading_turns r where r.user_id = (select auth.uid())
    order by r.session_id, r.id
  ) first_turn order by first_turn.latest desc
  limit 25 offset greatest(p_offset, 0)
$$;
revoke all on function public.trn_reading_history(integer) from public, anon;
grant execute on function public.trn_reading_history(integer) to authenticated;

-- Only the service can verify a continuation before reserving credits or contacting the agent.
create or replace function public.trn_reading_context(p_user uuid, p_session text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('edition',r.edition,'draw',r.draw,'spread',r.spread,
    'mode',r.mode,'tarot_ticket',r.tarot_ticket)
  from public.trn_reading_turns r
  where r.user_id=p_user and r.session_id=p_session order by r.id limit 1
$$;
revoke all on function public.trn_reading_context(uuid,text) from public, anon, authenticated;
grant execute on function public.trn_reading_context(uuid,text) to service_role;
