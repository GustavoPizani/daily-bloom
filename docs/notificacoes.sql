-- RASCUNHO DB04a. NÃO APLICAR em nenhum banco ainda.
-- Revisar com o Gustavo antes de qualquer execução no Supabase.

-- Inscrições push do navegador (uma linha por aparelho/navegador).
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

create policy "dono gerencia as próprias inscrições"
  on public.push_subscriptions
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Avisos agendados (enviados depois por um job no servidor, ainda não existe).
create table if not exists public.avisos_agendados (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  titulo text not null,
  corpo text,
  url text not null default '/',
  enviar_em timestamptz not null,
  enviado_em timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists avisos_agendados_pendentes
  on public.avisos_agendados (enviar_em)
  where enviado_em is null;

alter table public.avisos_agendados enable row level security;

create policy "dono gerencia os próprios avisos"
  on public.avisos_agendados
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
