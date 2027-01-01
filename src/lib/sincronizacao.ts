// Gravação na nuvem com verificação de versão (sem mudar o banco).
// Cada aparelho guarda o "updated_at" que leu da nuvem. Só grava se a nuvem ainda
// estiver nessa versão; se outro aparelho gravou antes, não sobrescreve.

export type ErroBanco = { message: string } | null;

/** Operações mínimas sobre a linha do usuário em app_state. Implementada no store com o Supabase. */
export type BancoEstado = {
  lerAtualizado: (userId: string) => Promise<{ atualizadoEm: string | null; erro: ErroBanco }>;
  inserir: (userId: string, dados: unknown, agora: string) => Promise<{ erro: ErroBanco }>;
  /** Atualiza só se updated_at ainda for `esperado`. Devolve quantas linhas mudaram. */
  atualizarSe: (
    userId: string,
    dados: unknown,
    agora: string,
    esperado: string,
  ) => Promise<{ linhas: number; erro: ErroBanco }>;
};

export type ResultadoGravacao =
  | { status: "ok"; atualizadoEm: string }
  | { status: "conflito" }
  | { status: "erro"; mensagem: string };

export async function gravarNuvem(
  banco: BancoEstado,
  userId: string,
  dados: unknown,
  esperado: string | null,
  agora: string = new Date().toISOString(),
): Promise<ResultadoGravacao> {
  try {
    return await gravarComBanco(banco, userId, dados, esperado, agora);
  } catch (erro) {
    // Sem internet ou falha inesperada: é erro, nunca "gravou".
    return { status: "erro", mensagem: erro instanceof Error ? erro.message : "falha de rede" };
  }
}

async function gravarComBanco(
  banco: BancoEstado,
  userId: string,
  dados: unknown,
  esperado: string | null,
  agora: string,
): Promise<ResultadoGravacao> {
  if (esperado === null) {
    // Primeira gravação desta conta: só cria a linha se ela ainda não existir.
    const { erro } = await banco.inserir(userId, dados, agora);
    if (!erro) return { status: "ok", atualizadoEm: agora };
    const atual = await banco.lerAtualizado(userId);
    if (atual.erro) return { status: "erro", mensagem: atual.erro.message };
    return atual.atualizadoEm ? { status: "conflito" } : { status: "erro", mensagem: erro.message };
  }

  const { linhas, erro } = await banco.atualizarSe(userId, dados, agora, esperado);
  if (erro) return { status: "erro", mensagem: erro.message };
  if (linhas === 1) return { status: "ok", atualizadoEm: agora };
  return { status: "conflito" };
}
