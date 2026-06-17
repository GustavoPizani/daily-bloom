create table if not exists public.app_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.app_state enable row level security;

do $$ begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'app_state'
    and policyname = 'Users can select own app_state'
  ) then
    execute 'create policy "Users can select own app_state" on public.app_state for select using (auth.uid() = user_id)';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'app_state'
    and policyname = 'Users can insert own app_state'
  ) then
    execute 'create policy "Users can insert own app_state" on public.app_state for insert with check (auth.uid() = user_id)';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'app_state'
    and policyname = 'Users can update own app_state'
  ) then
    execute 'create policy "Users can update own app_state" on public.app_state for update using (auth.uid() = user_id)';
  end if;
end $$;
