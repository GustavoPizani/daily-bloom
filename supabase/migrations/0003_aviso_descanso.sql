-- RASCUNHO DB04 (aviso de descanso). NÃO APLICADO no Supabase ainda.
-- Aplicar só depois do "sim" do Gustavo.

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

create policy "dono lê as próprias inscrições"
  on public.push_subscriptions for select
  using (auth.uid() = user_id);

create policy "dono cria as próprias inscrições"
  on public.push_subscriptions for insert
  with check (auth.uid() = user_id);

create policy "dono apaga as próprias inscrições"
  on public.push_subscriptions for delete
  using (auth.uid() = user_id);

-- Um aviso de fim de descanso por vez e por pessoa: o cliente grava a linha ao começar
-- o descanso e marca cancelado ao pular ou terminar o treino com o app aberto.
create table if not exists public.aviso_descanso (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Cada descanso novo ganha um ciclo novo: a espera antiga percebe que não vale mais.
  ciclo uuid not null default gen_random_uuid(),
  enviar_em timestamptz not null,
  cancelado boolean not null default false,
  enviado_em timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists aviso_descanso_pendentes
  on public.aviso_descanso (enviar_em)
  where cancelado = false and enviado_em is null;

alter table public.aviso_descanso enable row level security;

create policy "dono lê o próprio aviso de descanso"
  on public.aviso_descanso for select
  using (auth.uid() = user_id);

create policy "dono grava o próprio aviso de descanso"
  on public.aviso_descanso for insert
  with check (auth.uid() = user_id);

create policy "dono atualiza o próprio aviso de descanso"
  on public.aviso_descanso for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
