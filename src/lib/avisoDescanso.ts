// Ligação do app com a função aviso-descanso (aviso de fim de descanso com app fechado).
// Falhas (sem rede, função não publicada, sem login) são engolidas: o descanso do app segue normal.
import type { SupabaseClient } from "@supabase/supabase-js";

// Pede à função o aviso para daqui a "segundos". A própria função grava a linha em aviso_descanso
// (com o ciclo novo), porque ela precisa criar o ciclo e a linha juntos.
export async function iniciarAvisoDescanso(sb: SupabaseClient, segundos: number, url = "/workout"): Promise<boolean> {
  try {
    const { error } = await sb.functions.invoke("aviso-descanso", { body: { segundos, url } });
    return !error;
  } catch {
    return false;
  }
}

// Marca o descanso atual como cancelado. Usado quando o descanso acaba com o app aberto,
// quando troca de exercício durante o descanso e ao terminar o treino.
export async function cancelarAvisoDescanso(sb: SupabaseClient): Promise<boolean> {
  try {
    const { data } = await sb.auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) return false;
    const { error } = await sb
      .from("aviso_descanso")
      .update({ cancelado: true, updated_at: new Date().toISOString() })
      .eq("user_id", userId);
    return !error;
  } catch {
    return false;
  }
}
