// Treino em andamento, guardado no próprio aparelho para sobreviver a F5, bloqueio e troca de app.
// Versão 2: lista de exercícios com ids (ver treinoSessao.ts). Lê a versão 1 e migra sem perder série.
// O snapshot some depois de 12 h ou ao terminar/descartar o treino.
import { migrarV1, sessaoValida, type Sessao } from "./treinoSessao";

const CHAVE = "reset-treino-em-andamento";
// Horário do último aviso de fim de descanso já feito. Separado do treino para o aviso global não reescrevê-lo.
const CHAVE_MARCA_DESCANSO = "reset-descanso-avisado";
const VERSAO = 2;
const MAX_MS = 12 * 60 * 60 * 1000;

export type TreinoSalvo = Sessao & { v: 2; salvoEm: number };

function temStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function salvarTreino(sessao: Sessao): void {
  if (!temStorage()) return;
  try {
    const snap: TreinoSalvo = { ...sessao, v: VERSAO, salvoEm: Date.now() };
    window.localStorage.setItem(CHAVE, JSON.stringify(snap));
  } catch {
    // Cota cheia ou modo privado: o treino segue só na memória.
  }
}

// Lê o snapshot bruto (versão 1 ou 2). Descarta o que está quebrado ou vencido.
// Não resolve a ficha: quem chama decide o que fazer quando a ficha não existe.
export function lerTreinoBruto(): (Record<string, unknown> & { v?: number }) | null {
  if (!temStorage()) return null;
  try {
    const raw = window.localStorage.getItem(CHAVE);
    if (!raw) return null;
    const snap = JSON.parse(raw) as Record<string, unknown> & { v?: number };
    const basico =
      snap &&
      typeof snap === "object" &&
      typeof snap.templateId === "string" &&
      typeof snap.sessionStartMs === "number";
    if (!basico || Date.now() - (snap.sessionStartMs as number) > MAX_MS) {
      apagarTreino();
      return null;
    }
    return snap;
  } catch {
    apagarTreino();
    return null;
  }
}

// Transforma o snapshot em sessão. Versão 1 precisa da ficha para dar nome aos exercícios.
export function restaurarTreino(
  bruto: Record<string, unknown> & { v?: number },
  tpl: { id: string; exercises: string[]; configs?: Record<string, { targetSets?: number; targetReps?: number; restSeconds?: number }> } | undefined,
): Sessao | null {
  if (bruto.v === VERSAO) {
    const { v: _v, salvoEm: _s, ...resto } = bruto as TreinoSalvo;
    return sessaoValida(resto) ? resto : null;
  }
  if (bruto.v === 1 && tpl) {
    try {
      return migrarV1(bruto as unknown as Parameters<typeof migrarV1>[0], tpl);
    } catch {
      return null;
    }
  }
  return null;
}

export function apagarTreino(): void {
  if (!temStorage()) return;
  try {
    window.localStorage.removeItem(CHAVE);
    window.localStorage.removeItem(CHAVE_MARCA_DESCANSO);
  } catch {
    // Nada a fazer.
  }
}

export function lerMarcaDescanso(): number | null {
  if (!temStorage()) return null;
  try {
    const raw = window.localStorage.getItem(CHAVE_MARCA_DESCANSO);
    const n = raw === null ? NaN : Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

export function gravarMarcaDescanso(restEndsAt: number): void {
  if (!temStorage()) return;
  try {
    window.localStorage.setItem(CHAVE_MARCA_DESCANSO, String(restEndsAt));
  } catch {
    // Sem marca: o pior caso é um aviso a mais.
  }
}
