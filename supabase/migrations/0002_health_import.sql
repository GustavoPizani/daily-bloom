-- Apple Health import via an iOS Shortcut.
--
-- The app gives each user a personal import token. The Shortcut reads Health samples for the
-- exact window of a workout and calls public.import_health(token, session, payload) with the
-- project's publishable key. The function runs as definer: it resolves the token to a user and
-- stores the payload, so the Shortcut never holds a user session or the secret key.

create table if not exists public.health_tokens (
  user_id uuid primary key references auth.users (id) on delete cascade,
  token text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.health_imports (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists health_imports_user_session on public.health_imports (user_id, session_id);

alter table public.health_tokens enable row level security;
alter table public.health_imports enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'health_tokens' and policyname = 'Own token select') then
    execute 'create policy "Own token select" on public.health_tokens for select using (auth.uid() = user_id)';
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'health_tokens' and policyname = 'Own token insert') then
    execute 'create policy "Own token insert" on public.health_tokens for insert with check (auth.uid() = user_id)';
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'health_tokens' and policyname = 'Own token update') then
    execute 'create policy "Own token update" on public.health_tokens for update using (auth.uid() = user_id)';
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'health_imports' and policyname = 'Own imports select') then
    execute 'create policy "Own imports select" on public.health_imports for select using (auth.uid() = user_id)';
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'health_imports' and policyname = 'Own imports delete') then
    execute 'create policy "Own imports delete" on public.health_imports for delete using (auth.uid() = user_id)';
  end if;
end $$;

create or replace function public.import_health(p_token text, p_session text, p_payload jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
begin
  if p_token is null or length(p_token) < 20 then
    raise exception 'invalid token';
  end if;
  select user_id into v_user from public.health_tokens where token = p_token;
  if v_user is null then
    raise exception 'invalid token';
  end if;
  if p_session is null or length(p_session) = 0 or length(p_session) > 64 then
    raise exception 'invalid session';
  end if;
  if pg_column_size(p_payload) > 200000 then
    raise exception 'payload too large';
  end if;
  insert into public.health_imports (user_id, session_id, payload) values (v_user, p_session, p_payload);
  return 'ok';
end;
$$;

revoke all on function public.import_health(text, text, jsonb) from public;
grant execute on function public.import_health(text, text, jsonb) to anon, authenticated;
