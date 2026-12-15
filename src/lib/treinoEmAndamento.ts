// Treino em andamento, guardado no próprio aparelho para sobreviver a F5, bloqueio e troca de app.
// Chave e versão próprias; o snapshot some depois de 12 h ou ao finalizar/cancelar o treino.

const CHAVE = "reset-treino-em-andamento";
const VERSAO = 1;
const MAX_MS = 12 * 60 * 60 * 1000;

export type SerieFeita = { reps: number; load: number };

export type TreinoSalvo = {
  v: number;
  templateId: string;
  sessionStartMs: number;
  exIdx: number;
  allSets: Record<number, SerieFeita[]>;
  restEndsAt: number | null;
  salvoEm: number;
};

type Estado = Omit<TreinoSalvo, "v" | "salvoEm">;

function temStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function salvarTreino(estado: Estado): void {
  if (!temStorage()) return;
  try {
    const snap: TreinoSalvo = { ...estado, v: VERSAO, salvoEm: Date.now() };
    window.localStorage.setItem(CHAVE, JSON.stringify(snap));
  } catch {
    // Cota cheia ou modo privado: o treino segue só na memória.
  }
}

export function lerTreino(): TreinoSalvo | null {
  if (!temStorage()) return null;
  try {
    const raw = window.localStorage.getItem(CHAVE);
    if (!raw) return null;
    const snap = JSON.parse(raw) as TreinoSalvo;
    const valido =
      snap &&
      snap.v === VERSAO &&
      typeof snap.templateId === "string" &&
      typeof snap.sessionStartMs === "number" &&
      typeof snap.exIdx === "number" &&
      snap.allSets !== null &&
      typeof snap.allSets === "object";
    if (!valido || Date.now() - snap.sessionStartMs > MAX_MS) {
      apagarTreino();
      return null;
    }
    return snap;
  } catch {
    apagarTreino();
    return null;
  }
}

export function apagarTreino(): void {
  if (!temStorage()) return;
  try {
    window.localStorage.removeItem(CHAVE);
  } catch {
    // Nada a fazer.
  }
}
