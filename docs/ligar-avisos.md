# Ligar os avisos de descanso (passo a passo)

Isto liga o aviso de fim de descanso com o app fechado. Não é preciso mexer no código.
Faça na ordem. Cada etapa diz o que você deve ver na tela.

**Regra de ouro:** a chave **privada** nunca vai para a Vercel, nunca vai para o código e nunca é colada em conversa. Ela só vai para o segredo `VAPID_PRIVATE_KEY` do Supabase.

**Antes de começar:** você precisa estar logado no painel do Supabase (supabase.com) e saber qual é o projeto do Reset.

---

## Parte A: Supabase

### Etapa 1: aplicar a tabela (migração 0003)

1. No painel do Supabase, abra o projeto do Reset.
2. No menu da esquerda, clique em **SQL Editor**.
3. Clique em **+ New query** (ou "Nova consulta").
4. Abra no computador o arquivo `supabase/migrations/0003_aviso_descanso.sql` (dentro da pasta `daily-bloom-aviso`), selecione tudo (Ctrl+A), copie (Ctrl+C) e cole na caixa do SQL Editor (Ctrl+V).
5. Clique em **Run**.

**Você deve ver:** a mensagem "Success. No rows returned" (ou "Success"). Se aparecer erro dizendo que algo "já existe", a tabela já foi criada: não rode de novo.

**Depois:** no menu, abra **Table Editor**. Devem aparecer as tabelas `aviso_descanso` e `push_subscriptions`.

### Etapa 2: criar os 3 segredos

Segredos são valores que só o servidor enxerga.

**2a. Gerar a chave privada no formato certo (no PowerShell):**

```powershell
cd C:\Users\gusta\source\repos\daily-bloom-aviso
node scripts\vapid-para-base64url.mjs "C:\Users\gusta\vapid-private.pem"
```

**Você deve ver:** "Chave privada copiada para a área de transferência (não foi mostrada)" e, logo abaixo, uma linha **"Chave pública ..."** com um texto de 87 letras e números. Essa chave pública você vai usar no segredo `VAPID_PUBLIC_KEY`.

**Confira:** abra o arquivo `.env.local` do projeto e compare a chave pública com o valor de `VITE_VAPID_PUBLIC_KEY`. Os dois têm que ser idênticos. Se forem diferentes, **pare** e avise o assistente. Não siga em frente.

**2b. Criar os segredos no Supabase:**

1. No painel, abra **Edge Functions** no menu da esquerda.
2. Clique na aba **Secrets** (ou **Manage secrets**, dependendo da tela).
3. Clique em **Add new secret** para cada um dos 3 abaixo:

| Nome do segredo | O que colocar como valor |
|---|---|
| `VAPID_PRIVATE_KEY` | Clique no campo e cole com **Ctrl+V** (é a chave que o script copiou). |
| `VAPID_PUBLIC_KEY` | A linha "Chave pública" que o script mostrou (é igual a `VITE_VAPID_PUBLIC_KEY`). |
| `VAPID_SUBJECT` | Um endereço no formato `mailto:seu-email@exemplo.com` (use o seu e-mail). |

**Você deve ver:** os 3 nomes listados na tela de segredos. Os valores aparecem escondidos (isso é normal).

**Depois:** limpe a área de transferência copiando qualquer texto simples (por exemplo, digite uma letra e copie).

**Já existem automaticamente** (não crie): `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`.

### Etapa 3: publicar a função

Esta etapa usa o terminal (PowerShell).

1. **Instalar o Supabase CLI** (só na primeira vez):

   ```powershell
   winget install Supabase.CLI
   ```

   **Você deve ver:** instalação concluída. Feche e abra o terminal depois.

2. **Entrar na sua conta:**

   ```powershell
   supabase login
   ```

   **Você deve ver:** o navegador abrir uma página de login do Supabase. Entre com a sua conta (a senha você digita lá, não no terminal). Depois a página mostra que a autorização foi feita.

3. **Ligar a pasta ao projeto.** O código do projeto é a parte do endereço antes de `.supabase.co`. Troque `SEU-CODIGO` pelo seu:

   ```powershell
   cd C:\Users\gusta\source\repos\daily-bloom-aviso
   supabase link --project-ref SEU-CODIGO
   ```

   **Você deve ver:** pedir a senha do banco. Digite a senha do banco do projeto (a que você definiu ao criar o projeto). Se não lembra, redefina em **Project Settings → Database**.

4. **Publicar a função:**

   ```powershell
   supabase functions deploy aviso-descanso
   ```

   **Você deve ver:** a linha "Deployed Functions ... aviso-descanso" no fim.

**Conferir no painel:** em **Edge Functions**, a função `aviso-descanso` aparece com o status **Active**.

---

## Parte B: Vercel

Só é preciso para o aviso funcionar no site publicado. Não faça isto antes de o assistente confirmar que o código foi para o ar.

1. No painel da Vercel, abra o projeto **daily-bloom**, depois **Settings → Environment Variables**.
2. **Confira** se existe a variável `VITE_VAPID_PUBLIC_KEY` (em **Production**, e em **Preview** se for testar no endereço de teste). O valor tem que ser o mesmo da chave pública.
3. **Não crie** `VAPID_PRIVATE_KEY` na Vercel. Ela fica só no Supabase.
4. Se você **criou ou mudou** `VITE_VAPID_PUBLIC_KEY`, faça um novo deploy: **Deployments → ⋯ → Redeploy**. Variável nova só entra no próximo deploy.

**Você deve ver:** a variável listada com o nome exato. O valor fica escondido (isso é normal).

---

## Etapa 4: testar no celular

1. Abra o Reset no iPhone (instalado na tela inicial) ou no Chrome.
2. Vá em **Ajustes**, bloco **Avisos**, e toque em **Ativar avisos**. Aceite a permissão.
3. Abra o painel do Supabase, **Table Editor**, tabela `push_subscriptions`. **Você deve ver:** uma linha nova com o seu aparelho.
4. Comece um treino, faça uma série e deixe o descanso de 30 segundos ou mais.
5. Feche o app (ou bloqueie o celular).

**Você deve ver:** cerca de 30 segundos depois, o aviso "Reset: descanso acabou".

**Se não aparecer:** veja as dúvidas abaixo.

---

## Dúvidas comuns

- **Não aparece linha em `push_subscriptions`:** a chave pública (`VITE_VAPID_PUBLIC_KEY`) precisa estar na Vercel (Parte B) e o app precisa ter sido publicado de novo depois disso.
- **O descanso é longo (mais de 2 minutos):** a função espera até 120 segundos por vez e chama a si mesma para terminar. Isso cabe no plano gratuito. Se o aviso não chegar em descanso longo, avise antes de mexer em qualquer coisa.
- **O iPhone não mostra o aviso:** o app precisa estar instalado na tela inicial (Compartilhar → Adicionar à Tela de Início) e a permissão precisa estar aceita.
- **Erro no painel (Logs da função):** copie a mensagem e mande para o assistente. Nunca mande senhas nem chaves.
