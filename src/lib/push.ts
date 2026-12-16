// Avisos (notificações) do Reset: permissão, service worker e inscrição push do navegador.
// Nada é enviado ao servidor daqui. A chave pública VAPID vem de VITE_VAPID_PUBLIC_KEY (vazia por padrão).

export type EstadoAvisos = "unsupported" | "default" | "granted" | "denied";

const VAPID_PUBLIC_KEY: string = import.meta.env.VITE_VAPID_PUBLIC_KEY ?? "";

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

export async function ativarAvisos(): Promise<{ ok: boolean; mensagem: string }> {
  if (!avisosSuportados()) return { ok: false, mensagem: "Este navegador não suporta avisos." };

  const permissao = await Notification.requestPermission();
  if (permissao !== "granted") return { ok: false, mensagem: "Permissão negada. Libere os avisos nas configurações do navegador." };

  const registro = await registrarServiceWorker();
  if (!registro) return { ok: false, mensagem: "Service worker indisponível neste navegador." };
  await navigator.serviceWorker.ready;

  if (!VAPID_PUBLIC_KEY) {
    return { ok: true, mensagem: "Permissão concedida. Chave VAPID ainda não configurada, então não há inscrição push." };
  }
  if (!("PushManager" in window)) {
    return { ok: true, mensagem: "Permissão concedida, mas este navegador não tem push." };
  }

  const inscricao =
    (await registro.pushManager.getSubscription()) ??
    (await registro.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64ParaBytes(VAPID_PUBLIC_KEY) as BufferSource,
    }));

  const salva = await salvarInscricao(inscricao);
  return {
    ok: true,
    mensagem: salva ? "Avisos ativados neste aparelho." : "Avisos ativados, mas a inscrição não foi salva. Entre na conta e tente de novo.",
  };
}

// Ao abrir o app (como o Real Sales faz): se o aviso já está permitido, confere a inscrição
// do navegador e regrava no servidor. Cobre o caso de o navegador ter renovado a inscrição.
export async function garantirInscricao(): Promise<void> {
  if (!avisosSuportados() || Notification.permission !== "granted") return;
  if (!VAPID_PUBLIC_KEY || !("PushManager" in window)) return;
  const registro = await navigator.serviceWorker.ready;
  const existente = await registro.pushManager.getSubscription();
  if (existente) await salvarInscricao(existente);
}

// Grava a inscrição na tabela push_subscriptions (RLS: só a própria pessoa).
// Falha silenciosa se não houver sessão: o aviso local continua funcionando.
export async function salvarInscricao(inscricao: PushSubscription): Promise<boolean> {
  const { supabase } = await import("./supabaseClient");
  const { data: sessao } = await supabase.auth.getSession();
  const userId = sessao.session?.user.id;
  if (!userId) return false;
  const json = inscricao.toJSON();
  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      user_id: userId,
      endpoint: inscricao.endpoint,
      p256dh: json.keys?.p256dh ?? "",
      auth: json.keys?.auth ?? "",
    },
    { onConflict: "endpoint" },
  );
  return !error;
}

// Aviso local pelo service worker. Não usa servidor nem biblioteca.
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
