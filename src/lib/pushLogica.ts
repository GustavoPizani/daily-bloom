// Lógica dos avisos sem navegador e sem cliente Supabase real, para testar com dados falsos.
// Usada por push.ts (inscrição) e workout.tsx (fim do descanso).
import type { SupabaseClient } from "@supabase/supabase-js";

// Com o app aberto, o aviso na tela só sai se o descanso acabou até 3 s antes da leitura.
// Depois disso (app voltou do segundo plano), o push do servidor já saiu e a tela não avisa de novo.
export const LIMITE_ATRASO_AVISO_MS = 3000;

export type LinhaInscricao = { user_id: string; endpoint: string; p256dh: string; auth: string };

// Se a linha desta pessoa para este endpoint já existe com as mesmas chaves, não mexe em nada.
// Senão, apaga a linha e insere de novo. Sem UPDATE: a tabela não tem essa permissão.
// Se a inserção falhar, tenta uma vez mais. Se a leitura falhar, devolve falso sem apagar nada.
export async function gravarInscricao(sb: SupabaseClient, linha: LinhaInscricao): Promise<boolean> {
  try {
    const { data, error } = await sb
      .from("push_subscriptions")
      .select("p256dh, auth")
      .eq("user_id", linha.user_id)
      .eq("endpoint", linha.endpoint)
      .limit(1);
    if (error || !Array.isArray(data)) return false;
    const atual = data[0];
    if (atual && atual.p256dh === linha.p256dh && atual.auth === linha.auth) return true;
  } catch {
    return false;
  }
  for (let tentativa = 1; tentativa <= 2; tentativa++) {
    try {
      await sb.from("push_subscriptions").delete().eq("user_id", linha.user_id).eq("endpoint", linha.endpoint);
      const { error } = await sb.from("push_subscriptions").insert(linha);
      if (!error) return true;
    } catch {
      // Rede ou sessão: tenta de novo na segunda rodada.
    }
  }
  return false;
}

// Confere no servidor se existe linha desta pessoa para este endpoint.
export async function inscricaoExisteNoServidor(sb: SupabaseClient, userId: string, endpoint: string): Promise<boolean> {
  try {
    const { data, error } = await sb
      .from("push_subscriptions")
      .select("id")
      .eq("user_id", userId)
      .eq("endpoint", endpoint)
      .limit(1);
    return !error && Array.isArray(data) && data.length > 0;
  } catch {
    return false;
  }
}

export type ResultadoFimDescanso = "sem-local" | "local-falhou" | "local-e-cancelado";

// Descanso acabou com o app na tela: mostra o aviso local e só depois cancela o push.
// Se a local falhar, o push continua valendo. Se o app voltou atrasado, a local não sai.
export async function aoFimDoDescanso(
  situacao: { visivel: boolean; atrasoMs: number },
  acoes: { mostrarLocal: () => Promise<boolean>; cancelarPush: () => Promise<unknown> },
): Promise<ResultadoFimDescanso> {
  if (!situacao.visivel || situacao.atrasoMs > LIMITE_ATRASO_AVISO_MS) return "sem-local";
  let ok = false;
  try {
    ok = await acoes.mostrarLocal();
  } catch {
    ok = false;
  }
  if (!ok) return "local-falhou";
  await acoes.cancelarPush();
  return "local-e-cancelado";
}
