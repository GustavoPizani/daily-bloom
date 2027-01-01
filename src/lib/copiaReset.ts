// Cópia dos dados do usuário (arquivo JSON), validação ao restaurar e zeragem.
// Lógica pura: sem Supabase, sem React. Testes em copiaReset.teste.mjs.

export const VERSAO_COPIA = 1;

const CHAVES_LISTA = [
  "todos",
  "habits",
  "morningChecklist",
  "foodRules",
  "workouts",
  "workoutTemplates",
  "trainingSessions",
  "meals",
  "fastFood",
] as const;

const CHAVES_OBJETO = ["todoHistory", "water", "morning", "weeklyPlan", "income", "targets", "profile", "hero"] as const;

export type ArquivoCopia = {
  app: "reset";
  tipo: "copia";
  versao: number;
  geradoEm: string;
  dados: Record<string, unknown>;
};

/** Monta o conteúdo do arquivo. Nada de e-mail, senha ou token entra aqui. */
export function montarCopia(dados: Record<string, unknown>, agora: Date = new Date()): ArquivoCopia {
  return { app: "reset", tipo: "copia", versao: VERSAO_COPIA, geradoEm: agora.toISOString(), dados };
}

/** Ex.: reset-copia-2027-01-01-2115.json (hora local, para o nome fazer sentido para quem guarda). */
export function nomeArquivoCopia(agora: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  const data = `${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}`;
  return `reset-copia-${data}-${p(agora.getHours())}${p(agora.getMinutes())}.json`;
}

export type ResultadoValidacao = { ok: true; dados: Record<string, unknown>; geradoEm: string } | { ok: false; erro: string };

const ERRO_ARQUIVO = "Este arquivo não é uma cópia do Reset. Nada foi alterado.";
const LIMITE_BYTES = 20 * 1024 * 1024;

const ehObjeto = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);

/** Confere a forma da cópia antes de qualquer mudança. Arquivo errado ou estragado é recusado. */
export function validarCopia(texto: string): ResultadoValidacao {
  if (texto.length > LIMITE_BYTES) return { ok: false, erro: ERRO_ARQUIVO };
  let arquivo: unknown;
  try {
    arquivo = JSON.parse(texto);
  } catch {
    return { ok: false, erro: ERRO_ARQUIVO };
  }
  if (!ehObjeto(arquivo) || arquivo.app !== "reset" || arquivo.tipo !== "copia") return { ok: false, erro: ERRO_ARQUIVO };
  if (arquivo.versao !== VERSAO_COPIA) return { ok: false, erro: "Esta cópia é de uma versão que este app não reconhece. Nada foi alterado." };
  if (typeof arquivo.geradoEm !== "string" || Number.isNaN(Date.parse(arquivo.geradoEm))) return { ok: false, erro: ERRO_ARQUIVO };
  const dados = arquivo.dados;
  if (!ehObjeto(dados)) return { ok: false, erro: ERRO_ARQUIVO };
  for (const k of CHAVES_LISTA) if (!Array.isArray(dados[k])) return { ok: false, erro: ERRO_ARQUIVO };
  for (const k of CHAVES_OBJETO) if (!ehObjeto(dados[k])) return { ok: false, erro: ERRO_ARQUIVO };
  return { ok: true, dados, geradoEm: arquivo.geradoEm };
}

/**
 * Dados de "Recomeçar do zero": zera histórico, XP, rotina, metas e refeições.
 * Mantém fichas de treino, perfil, medidas, remédios, registro de remédios e meta de calorias.
 * `vazio` é a conta em branco (mesma usada no logout); `atual` são os dados de agora.
 */
export function zerarDados(atual: Record<string, unknown>, vazio: Record<string, unknown>): Record<string, unknown> {
  const hero = (atual.hero ?? {}) as Record<string, unknown>;
  return {
    ...vazio,
    workoutTemplates: atual.workoutTemplates,
    exerciseMeta: atual.exerciseMeta,
    exerciseNameCache: atual.exerciseNameCache,
    exerciseGifCache: atual.exerciseGifCache,
    profile: atual.profile,
    weightLog: atual.weightLog,
    bioimpedanceHistory: atual.bioimpedanceHistory,
    medications: atual.medications,
    medicationLog: atual.medicationLog,
    calorieGoal: atual.calorieGoal,
    hero: { name: hero.name, avatarSeed: hero.avatarSeed, body: hero.body },
  };
}
