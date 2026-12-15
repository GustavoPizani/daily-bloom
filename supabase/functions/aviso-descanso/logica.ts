// Lógica do aviso de fim de descanso. Não importa nada do Deno nem do Supabase:
// tudo que mexe com o mundo entra pelo parâmetro "d", para o teste rodar em Node.

// Uma chamada da função espera no máximo isto, para caber nos 150 s do plano gratuito.
export const TETO_ESPERA_MS = 120_000;
export const SEGUNDOS_MIN = 1;
export const SEGUNDOS_MAX = 600;

export type Payload = { title: string; body: string; url: string; tag: string };

export type Aviso = {
  userId: string;
  ciclo: string;
  enviarEm: number; // epoch em ms
  payload: Payload;
};

export type LinhaAviso = { ciclo: string; cancelado: boolean; enviado_em: string | null } | null;

export type Assinatura = { endpoint: string; keys: { p256dh: string; auth: string } };

export interface Dependencias {
  agora(): number;
  dormir(ms: number): Promise<void>;
  lerAviso(userId: string): Promise<LinhaAviso>;
  listarAssinaturas(userId: string): Promise<Assinatura[]>;
  enviarPush(assinatura: Assinatura, payload: Payload): Promise<"ok" | "expirada">;
  removerAssinatura(endpoint: string): Promise<void>;
  marcarEnviado(userId: string, ciclo: string, quando: number): Promise<void>;
  // Chama a própria função de novo com o mesmo aviso; a nova chamada espera o resto.
  encadear(aviso: Aviso): Promise<void>;
}

export type Resultado = "enviado" | "encadeado" | "parado";

export function validarSegundos(valor: unknown): number | null {
  if (typeof valor !== "number" || !Number.isInteger(valor)) return null;
  if (valor < SEGUNDOS_MIN || valor > SEGUNDOS_MAX) return null;
  return valor;
}

// Relê a linha antes de qualquer envio: vale só se for o mesmo ciclo e não estiver cancelada.
async function continuaValido(d: Dependencias, aviso: Aviso): Promise<boolean> {
  const linha = await d.lerAviso(aviso.userId);
  return linha !== null && linha.ciclo === aviso.ciclo && !linha.cancelado;
}

export async function esperarEEnviar(d: Dependencias, aviso: Aviso): Promise<Resultado> {
  const restante = aviso.enviarEm - d.agora();

  if (restante > TETO_ESPERA_MS) {
    await d.dormir(TETO_ESPERA_MS);
    if (!(await continuaValido(d, aviso))) return "parado";
    await d.encadear(aviso);
    return "encadeado";
  }

  await d.dormir(Math.max(0, restante));
  if (!(await continuaValido(d, aviso))) return "parado";

  // iPhone exige mostrar todo push: nada é filtrado aqui nem no sw.js.
  const assinaturas = await d.listarAssinaturas(aviso.userId);
  for (const a of assinaturas) {
    const r = await d.enviarPush(a, aviso.payload);
    if (r === "expirada") await d.removerAssinatura(a.endpoint);
  }
  await d.marcarEnviado(aviso.userId, aviso.ciclo, d.agora());
  return "enviado";
}
