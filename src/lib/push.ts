// Avisos (notificações) do Reset: permissão, service worker e inscrição push do navegador.
// A inscrição vai para a tabela push_subscriptions (RLS: só a própria pessoa).
// A chave pública VAPID vem de VITE_VAPID_PUBLIC_KEY (vazia por padrão).
import { gravarInscricao, inscricaoExisteNoServidor } from "./pushLogica";

export type EstadoAvisos = "unsupported" | "default" | "granted" | "denied";

const VAPID_PUBLIC_KEY: string = import.meta.env.VITE_VAPID_PUBLIC_KEY ?? "";

// Tempo máximo de espera para uma etapa do navegador. Sem isso, um botão poderia ficar travado.
const TEMPO_LIMITE_MS = 15000;

export function avisosSuportados(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "Notification" in window;
}

export function estadoAvisos(): EstadoAvisos {
  if (!avisosSuportados()) return "unsupported";
  return Notification.permission as EstadoAvisos;
}

export async function registrarServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  return navigator.serviceWorker.register("/sw.js", { scope: "/" });
}

function base64ParaBytes(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

function comTempoLimite<T>(promessa: Promise<T>, nome: string, ms = TEMPO_LIMITE_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = setTimeout(() => reject(new Error(`${nome} demorou demais`)), ms);
    promessa.then(
      (v) => {
        clearTimeout(id);
        resolve(v);
      },
      (e) => {
        clearTimeout(id);
        reject(e);
      },
    );
  });
}

function descreverErro(erro: unknown): string {
  return erro instanceof Error ? erro.message : String(erro);
}

// Usa a inscrição que o navegador já tem; se não houver, cria uma nova com a chave pública.
async function obterOuCriarInscricao(registro: ServiceWorkerRegistration): Promise<PushSubscription> {
  return (
    (await registro.pushManager.getSubscription()) ??
    (await registro.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64ParaBytes(VAPID_PUBLIC_KEY) as BufferSource,
    }))
  );
}

async function ativarAvisosSemLimite(): Promise<{ ok: boolean; mensagem: string }> {
  if (!avisosSuportados()) return { ok: false, mensagem: "Este navegador não suporta avisos." };

  const permissao = await Notification.requestPermission();
  if (permissao !== "granted") return { ok: false, mensagem: "Permissão negada. Libere os avisos nas configurações do navegador." };

  const registro = await registrarServiceWorker();
  if (!registro) return { ok: false, mensagem: "Service worker indisponível neste navegador." };
  await comTempoLimite(navigator.serviceWorker.ready, "O service worker");

  if (!VAPID_PUBLIC_KEY) {
    return { ok: true, mensagem: "Permissão concedida. Chave VAPID ainda não configurada, então não há inscrição push." };
  }
  if (!("PushManager" in window)) {
    return { ok: true, mensagem: "Permissão concedida, mas este navegador não tem push." };
  }

  const inscricao = await obterOuCriarInscricao(registro);
  const salva = await salvarInscricao(inscricao);
  return {
    ok: true,
    mensagem: salva ? "Avisos ativados neste aparelho." : "Avisos ativados, mas a inscrição não foi salva. Entre na conta e tente de novo.",
  };
}

// Botão "Ativar avisos": nunca lança erro. Falha vira mensagem na tela.
export async function ativarAvisos(): Promise<{ ok: boolean; mensagem: string }> {
  try {
    return await comTempoLimite(ativarAvisosSemLimite(), "A ativação", 30000);
  } catch (erro) {
    return { ok: false, mensagem: `Não foi possível ativar os avisos: ${descreverErro(erro)}.` };
  }
}

// Ao abrir o app e depois do login: com permissão concedida, garante a inscrição deste aparelho.
// Se o navegador não tem inscrição ainda, cria uma; se tem, regrava no servidor.
export async function garantirInscricao(): Promise<void> {
  if (!avisosSuportados() || Notification.permission !== "granted") return;
  if (!VAPID_PUBLIC_KEY || !("PushManager" in window)) return;
  const registro = await comTempoLimite(navigator.serviceWorker.ready, "O service worker");
  await salvarInscricao(await obterOuCriarInscricao(registro));
}

// Grava a inscrição do aparelho na tabela. Falha silenciosa se não houver sessão.
export async function salvarInscricao(inscricao: PushSubscription): Promise<boolean> {
  try {
    const { supabase } = await import("./supabaseClient");
    const { data: sessao } = await supabase.auth.getSession();
    const userId = sessao.session?.user.id;
    if (!userId) return false;
    const json = inscricao.toJSON();
    return await gravarInscricao(supabase, {
      user_id: userId,
      endpoint: inscricao.endpoint,
      p256dh: json.keys?.p256dh ?? "",
      auth: json.keys?.auth ?? "",
    });
  } catch {
    return false;
  }
}

// Confere se este aparelho está cadastrado no servidor (não só no navegador).
export async function cadastradoNesteAparelho(): Promise<boolean> {
  try {
    if (!avisosSuportados() || Notification.permission !== "granted" || !("PushManager" in window)) return false;
    const registro = await navigator.serviceWorker.getRegistration();
    if (!registro) return false;
    const inscricao = await registro.pushManager.getSubscription();
    if (!inscricao) return false;
    const { supabase } = await import("./supabaseClient");
    const { data: sessao } = await supabase.auth.getSession();
    const userId = sessao.session?.user.id;
    if (!userId) return false;
    return await inscricaoExisteNoServidor(supabase, userId, inscricao.endpoint);
  } catch {
    return false;
  }
}

// Aviso local pelo service worker (app aberto). Não usa servidor. Devolve false se não conseguir mostrar.
export async function avisoLocalDescanso(): Promise<boolean> {
  try {
    if (!avisosSuportados() || Notification.permission !== "granted") return false;
    const registro = await comTempoLimite(navigator.serviceWorker.ready, "O service worker", 3000);
    // "vibrate" existe nos navegadores, mas não está no tipo NotificationOptions do TypeScript.
    const opcoes = {
      body: "Hora da próxima série.",
      icon: "/icon.svg",
      badge: "/icon.svg",
      vibrate: [200, 100, 200],
      requireInteraction: true,
      renotify: true,
      tag: "descanso",
      data: { url: "/workout" },
    };
    await registro.showNotification("Reset: descanso acabou", opcoes as NotificationOptions);
    return true;
  } catch {
    return false;
  }
}

// Aviso local de teste (botão "Teste local").
export async function avisoDeTeste(): Promise<boolean> {
  if (!avisosSuportados() || Notification.permission !== "granted") return false;
  const registro = await navigator.serviceWorker.ready;
  // "vibrate" existe nos navegadores, mas não está no tipo NotificationOptions do TypeScript.
  const opcoes = {
    body: "Se você está vendo isso, os avisos funcionam neste aparelho.",
    icon: "/icon.svg",
    badge: "/icon.svg",
    vibrate: [200, 100, 200],
    requireInteraction: true,
    renotify: true,
    tag: "teste-aviso",
    data: { url: "/settings" },
  };
  await registro.showNotification("Reset: teste de aviso", opcoes as NotificationOptions);
  return true;
}
