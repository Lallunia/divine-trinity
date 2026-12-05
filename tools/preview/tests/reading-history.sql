-- Run with psql -v ON_ERROR_STOP=1 against the local preview. Synthetic rows are rolled back.
begin;
insert into auth.users(id) values ('5c011a79-2307-400f-81e9-e1b46c51cae7'), ('6c011a79-2307-400f-81e9-e1b46c51cae7');

do $$
declare
  owner uuid := '5c011a79-2307-400f-81e9-e1b46c51cae7';
  saved jsonb := jsonb_build_object(
    'session_id','sess_readingfixture','request_id','ade78676-42d2-48d3-83ae-b5acbac41326',
    'q','Which card?', 'methods','["tarot"]'::jsonb,'depth','std','mode','tarot','deck','Celestial Origin','spread','one',
    'response',jsonb_build_object('trace','{"turn_id":"turn_one"}'::jsonb,'answer',jsonb_build_object('overview',repeat('a',1300)),
      'draw','[{"card_id":"SW09","position":"focus","orientation":"upright"}]'::jsonb, 'usedProfile',false,'receipt','{"cost":0}'::jsonb));
begin
  perform public.trn_save_reading_turn(owner,saved);
  perform public.trn_save_reading_turn(owner,saved);
  saved := jsonb_set(jsonb_set(jsonb_set(saved,'{q}','"Remember the card?"'),'{request_id}','"9ce78676-42d2-48d3-83ae-b5acbac41327"'),'{response,trace,turn_id}','"turn_two"');
  perform public.trn_save_reading_turn(owner,saved);
  if (public.trn_reading_context(owner,'sess_readingfixture')->>'edition') <> 'Celestial Origin' then raise exception 'Lost original edition'; end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub','5c011a79-2307-400f-81e9-e1b46c51cae7',true);
do $$ begin
  if (select count(*) from public.trn_reading_turns) <> 2 then raise exception 'Retry inserted duplicate'; end if;
  if (select min(length(reply->>'overview')) from public.trn_reading_turns) <> 1300 then raise exception 'Answer was truncated'; end if;
  if (select count(*) from public.trn_reading_history(0)) <> 1 then raise exception 'Session grouping failed'; end if;
  if (select question from public.trn_reading_history(0)) <> 'Which card?' then raise exception 'Lost first question'; end if;
  if has_function_privilege(current_user,'public.trn_save_reading_turn(uuid,jsonb)','execute') then raise exception 'Member can modify paid history'; end if;
  if has_function_privilege(current_user,'public.trn_reading_context(uuid,text)','execute') then raise exception 'Member can call internal verifier'; end if;
end $$;
select set_config('request.jwt.claim.sub','6c011a79-2307-400f-81e9-e1b46c51cae7',true);
do $$ begin
  if exists(select from public.trn_reading_turns) or exists(select from public.trn_reading_history(0)) then raise exception 'Cross-account transcript access'; end if;
end $$;
rollback;
