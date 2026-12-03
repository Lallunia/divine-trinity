-- Applied to Supabase project pozlnugqmxtuybhanqtz on 2026-12-03 (kept here for reference).
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  birth jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles: read own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: update own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create table public.saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('reading','card','affirmation','chart','note')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index saved_items_user_created_idx on public.saved_items (user_id, created_at desc);
alter table public.saved_items enable row level security;
create policy "saved: read own" on public.saved_items for select to authenticated using ((select auth.uid()) = user_id);
create policy "saved: insert own" on public.saved_items for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "saved: update own" on public.saved_items for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "saved: delete own" on public.saved_items for delete to authenticated using ((select auth.uid()) = user_id);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, birth)
  values (new.id,
          nullif(left(new.raw_user_meta_data->>'display_name', 60), ''),
          case when jsonb_typeof(new.raw_user_meta_data->'guest_birth') = 'object' then new.raw_user_meta_data->'guest_birth' end);
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
