// Aviso de fim de descanso (Web Push). Responde 202 na hora e espera em segundo plano.
// Descanso longo encadeia: cada chamada espera no máximo TETO_ESPERA_MS e chama a próxima.
// Chave privada VAPID só pela variável VAPID_PRIVATE_KEY do Supabase (nunca neste arquivo).
// NÃO publicado: aguardando o "sim" do Gustavo.

import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { esperarEEnviar, validarSegundos, type Aviso, type Dependencias } from "./logica.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const VAPID_PRIVATE_KEY = Deno.env.get("VAPID_PRIVATE_KEY")!;
const VAPID_PUBLIC_KEY = Deno.env.get("VAPID_PUBLIC_KEY")!;
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT")!; // "mailto:..." definido no painel, não no código

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });

// Dependências reais (o serviço ignora RLS, por isso sempre filtra pelo user_id).
function depsServico(): Dependencias {
  return {
    agora: () => Date.now(),
    dormir: (ms) => new Promise((r) => setTimeout(r, ms)),
    async lerAviso(userId) {
      const { data, error } = await admin
        .from("aviso_descanso")
        .select("ciclo, cancelado, enviado_em")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    async listarAssinaturas(userId) {
      const { data, error } = await admin
        .from("push_subscriptions")
        .select("endpoint, p256dh, auth")
        .eq("user_id", userId);
      if (error) throw error;
      return (data ?? []).map((l) => ({ endpoint: l.endpoint, keys: { p256dh: l.p256dh, auth: l.auth } }));
    },
    async enviarPush(assinatura, payload) {
      try {
        await webpush.sendNotification(assinatura, JSON.stringify(payload), { TTL: 300, urgency: "high" });
        return "ok";
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) return "expirada";
        throw err;
      }
    },
    async removerAssinatura(endpoint) {
      await admin.from("push_subscriptions").delete().eq("endpoint", endpoint);
    },
    async marcarEnviado(userId, ciclo, quando) {
      await admin
        .from("aviso_descanso")
        .update({ enviado_em: new Date(quando).toISOString() })
        .eq("user_id", userId)
        .eq("ciclo", ciclo);
    },
    async encadear(aviso) {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/aviso-descanso`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ continuar: aviso }),
      });
      if (!res.ok) throw new Error(`encadeamento falhou: ${res.status}`);
    },
  };
}

// CORS: o app chama a função pelo navegador. A segurança é o login por token, não a origem.
const CABECALHOS_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(corpo: unknown, status: number): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CABECALHOS_CORS, "content-type": "application/json" },
  });
}

function ehAviso(x: unknown): x is Aviso {
  const a = x as Aviso;
  return !!a && typeof a.userId === "string" && typeof a.ciclo === "string" && typeof a.enviarEm === "number" && !!a.payload;
}

Deno.serve(async (req) => {
  // Pedido prévio do navegador (CORS): responde antes de qualquer outra checagem.
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CABECALHOS_CORS });
  if (req.method !== "POST") return json({ erro: "método não permitido" }, 405);
  const corpo = await req.json().catch(() => null);

  // Chamada encadeada: só a própria função, com a chave de serviço, pode continuar uma espera.
  if (corpo && typeof corpo === "object" && "continuar" in corpo) {
    if (req.headers.get("authorization") !== `Bearer ${SERVICE_ROLE_KEY}`) return json({ erro: "não autorizado" }, 401);
    if (!ehAviso(corpo.continuar)) return json({ erro: "aviso inválido" }, 400);
    const aviso = corpo.continuar;
    EdgeRuntime.waitUntil(
      esperarEEnviar(depsServico(), aviso).catch((err) => console.error("aviso-descanso (encadeado)", err)),
    );
    return json({ ok: true }, 202);
  }

  // Chamada do app: confere o login do usuário.
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  if (!jwt) return json({ erro: "sem login" }, 401);
  const doUsuario = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false },
  });
  const { data: { user }, error: erroUsuario } = await doUsuario.auth.getUser(jwt);
  if (erroUsuario || !user) return json({ erro: "sem login" }, 401);

  const segundos = validarSegundos((corpo as { segundos?: unknown } | null)?.segundos);
  if (segundos === null) return json({ erro: "segundos deve ser inteiro entre 1 e 600" }, 400);

  const ciclo = crypto.randomUUID();
  const enviarEm = Date.now() + segundos * 1000;
  const url = typeof (corpo as { url?: unknown }).url === "string" ? (corpo as { url: string }).url : "/workout";

  // RLS: o usuário só grava a própria linha.
  const { error: erroGravar } = await doUsuario.from("aviso_descanso").upsert(
    {
      user_id: user.id,
      ciclo,
      enviar_em: new Date(enviarEm).toISOString(),
      cancelado: false,
      enviado_em: null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (erroGravar) return json({ erro: "não foi possível agendar" }, 500);

  const aviso: Aviso = {
    userId: user.id,
    ciclo,
    enviarEm,
    payload: { title: "Reset: descanso acabou", body: "Hora da próxima série.", url, tag: "descanso" },
  };
  EdgeRuntime.waitUntil(
    esperarEEnviar(depsServico(), aviso).catch((err) => console.error("aviso-descanso", err)),
  );
  return json({ ciclo, enviar_em: new Date(enviarEm).toISOString() }, 202);
});
