-- Private, insert-once original card assignments. New profile calculations never replace the original.
create table if not exists public.dt_identity_assignments (
  user_id uuid primary key references auth.users(id) on delete cascade,
  assignment jsonb not null check (jsonb_typeof(assignment) = 'array' and jsonb_array_length(assignment) = 3),
  created_at timestamptz not null default now()
);
alter table public.dt_identity_assignments enable row level security;
revoke all on public.dt_identity_assignments from public, anon, authenticated;
grant select, insert on public.dt_identity_assignments to authenticated;
drop policy if exists identity_read_own on public.dt_identity_assignments;
create policy identity_read_own on public.dt_identity_assignments for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists identity_create_own on public.dt_identity_assignments;
create policy identity_create_own on public.dt_identity_assignments for insert to authenticated with check (user_id = (select auth.uid()));
