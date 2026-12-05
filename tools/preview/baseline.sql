-- Minimal local copy of the pre-existing customer schema. All users and balances here are synthetic.
create table public.profiles(id uuid primary key references auth.users on delete cascade, display_name text, birth jsonb, created_at timestamptz default now(), updated_at timestamptz default now());
alter table public.profiles enable row level security;
create policy own_profile on public.profiles for all to authenticated using (id=auth.uid()) with check (id=auth.uid());
grant select,update on public.profiles to authenticated;
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.profiles(id,display_name,birth) values(new.id,nullif(left(new.raw_user_meta_data->>'display_name',60),''),case when jsonb_typeof(new.raw_user_meta_data->'guest_birth')='object' then new.raw_user_meta_data->'guest_birth' end); return new; end $$;
create trigger profile_on_signup after insert on auth.users for each row execute function public.handle_new_user();
create table public.saved_items(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade, kind text not null,payload jsonb default '{}',created_at timestamptz default now());
alter table public.saved_items enable row level security;
create policy own_items on public.saved_items for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
grant select,insert,update,delete on public.saved_items to authenticated;
create table public.adm_settings(key text primary key,value jsonb not null,updated_at timestamptz default now());
create table public.trn_quota(user_id uuid references auth.users on delete cascade,day date not null,used int default 0,primary key(user_id,day));
create table public.trn_usage(id bigint generated always as identity primary key,created_at timestamptz default now(),methods text[] default '{}',depth text default 'std',credits int default 0,input_tokens int default 0,output_tokens int default 0,cost_sek numeric default 0,status text default 'pending');
create function public.adm_is_owner() returns boolean language sql stable as $$ select false $$;
create function public.trn_settings() returns jsonb language sql stable security definer set search_path='' as $$ select value from public.adm_settings where key='trinorya' $$;
create function public.trn_month_cost() returns numeric language sql stable security definer set search_path='' as $$ select coalesce(sum(cost_sek),0) from public.trn_usage where created_at>=date_trunc('month',now()) $$;
create function public.trn_credit_cost(p_methods text[],p_depth text) returns integer language sql immutable as $$ select greatest(1,coalesce(array_length(p_methods,1),0))*case p_depth when 'quick' then 1 when 'det' then 3 else 2 end $$;
insert into public.adm_settings(key,value) values ('trinorya','{"enabled":true,"monthlyCapSek":100,"dailyCredits":10,"model":"gpt-6.2-sol","priceInUsd":0.5,"priceOutUsd":2.5,"usdSek":11}');
