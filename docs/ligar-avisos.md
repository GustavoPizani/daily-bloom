# Ligar os avisos de descanso (passo a passo)

Isto liga o aviso de fim de descanso com o app fechado. Não é preciso mexer no código.
Faça na ordem. Cada etapa diz o que você deve ver na tela.

**Antes de começar:** você precisa estar logado no painel do Supabase (supabase.com) e saber qual é o projeto do Reset.

---

## Etapa 1: aplicar a tabela (migração 0003)

1. No painel do Supabase, abra o projeto do Reset.
2. No menu da esquerda, clique em **SQL Editor**.
3. Clique em **+ New query** (ou "Nova consulta").
4. Abra no computador o arquivo `supabase/migrations/0003_aviso_descanso.sql` (dentro da pasta do projeto `daily-bloom-aviso`), selecione tudo (Ctrl+A), copie (Ctrl+C) e cole na caixa do SQL Editor (Ctrl+V).
5. Clique em **Run**.

**Você deve ver:** a mensagem "Success. No rows returned" (ou "Success"). Se aparecer erro dizendo que algo "já existe", é porque já foi aplicada: não rode de novo.

**Depois:** no menu, abra **Table Editor**. Deve aparecer a tabela `aviso_descanso` e a tabela `push_subscriptions`.

---

## Etapa 2: criar os 3 segredos

Segredos são valores que só o servidor enxerga. Eles não vão para o código.

1. No painel, abra **Edge Functions** no menu da esquerda.
2. Clique na aba **Secrets** (ou em **Manage secrets**, dependendo da tela).
3. Clique em **Add new secret** para cada um dos 3 abaixo:

| Nome do segredo | O que colocar como valor |
|---|---|
| `VAPID_PRIVATE_KEY` | A chave **privada** VAPID. Ela está no seu computador, fora do projeto. Cole o valor sem espaços. |
| `VAPID_PUBLIC_KEY` | A mesma chave **pública** que está em `VITE_VAPID_PUBLIC_KEY` no arquivo `.env.local` do projeto. Copie o valor dali. |
| `VAPID_SUBJECT` | Um endereço de contato no formato `mailto:seu-email@exemplo.com` (use o seu e-mail). |

**Você deve ver:** os 3 nomes listados na tela de segredos. Os valores aparecem escondidos (isso é normal). Não cole esses valores em nenhum lugar público.

**Atenção:** o `SUPABASE_SERVICE_ROLE_KEY`, o `SUPABASE_URL` e o `SUPABASE_ANON_KEY` já existem automaticamente. Você não precisa criar esses três.

---

## Etapa 3: publicar a função

Esta etapa usa o terminal (o programa de linha de comando do computador).

1. **Instalar o Supabase CLI** (só na primeira vez). No terminal do Windows (PowerShell), digite:

   ```powershell
   winget install Supabase.CLI
   ```

   **Você deve ver:** uma mensagem de instalação concluída. Feche e abra o terminal depois.

2. **Entrar na sua conta.** Digite:

   ```powershell
   supabase login
   ```

   **Você deve ver:** o navegador abrir uma página de login do Supabase. Entre com a sua conta (você digita a senha, não o assistente). Depois a página mostra que a autorização foi feita.

3. **Ligar a pasta ao projeto.** Descubra o código do projeto: no painel, é a parte do endereço que fica antes de `.supabase.co` (ex.: `abcdwxyz`). Depois digite, trocando `SEU-CODIGO` pelo código:

   ```powershell
   cd C:\Users\gusta\source\repos\daily-bloom-aviso
   supabase link --project-ref SEU-CODIGO
   ```

   **Você deve ver:** pedir a senha do banco. Digite a senha do banco do projeto (a que você definiu ao criar o projeto). Se você não sabe, redefina em **Project Settings → Database** no painel.

4. **Publicar a função.** Digite:

   ```powershell
   supabase functions deploy aviso-descanso
   ```

   **Você deve ver:** a linha "Deployed Functions on project ... aviso-descanso" no fim.

**Conferir no painel:** em **Edge Functions**, a função `aviso-descanso` aparece com o status **Active**.

---

## Etapa 4: testar no celular

1. Abra o Reset no iPhone (instalado na tela inicial) ou no Chrome.
2. Vá em **Ajustes**, bloco **Avisos**, e toque em **Ativar avisos**. Aceite a permissão.
3. Abra o painel do Supabase, **Table Editor**, tabela `push_subscriptions`. **Você deve ver:** uma linha nova com o seu aparelho.
4. Comece um treino, faça uma série e deixe o descanso de 30 segundos ou mais.
5. Feche o app (ou bloqueie o celular).

**Você deve ver:** cerca de 30 segundos depois, o aviso "Reset: descanso acabou".

**Se não aparecer:** veja a etapa de dúvidas abaixo.

---

## Dúvidas comuns

- **O descanso é longo (mais de 2 minutos):** a função espera até 120 segundos por vez e chama a si mesma para terminar. Isso funciona dentro do limite do plano gratuito. Se o aviso não chegar em descansos longos, avise antes de mexer em qualquer coisa.
- **"Ativar avisos" não cria linha em `push_subscriptions`:** a chave pública (`VITE_VAPID_PUBLIC_KEY`) precisa estar preenchida no projeto e na publicação da Vercel.
- **A função dá erro no painel (Logs):** copie a mensagem e mande para o assistente. Não mande senhas nem chaves.
