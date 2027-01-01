// Gravação na nuvem com verificação de versão (sem mudar o banco).
// Cada aparelho guarda a versão (updated_at) que leu da nuvem (a "base").
// A gravação só passa se a nuvem ainda estiver nessa base. Se não estiver, vê se
// a nuvem já tem a gravação deste aparelho (resposta perdida) antes de chamar de conflito.

export type ErroBanco = { message: string } | null;
export type Dados = Record<string, unknown>;

/** O que este aparelho mandou e não teve resposta (rede caiu depois de enviar). */
export type Tentativa = { agora: string; texto: string };

/** Operações mínimas sobre a linha do usuário em app_state. Implementada no store com o Supabase. */
export type BancoEstado = {
  lerAtualizado: (userId: string) => Promise<{ atualizadoEm: string | null; dados: Dados | null; erro: ErroBanco }>;
  inserir: (userId: string, dados: Dados, agora: string) => Promise<{ erro: ErroBanco }>;
  /** Atualiza só se updated_at ainda for `esperado`. Devolve quantas linhas mudaram. */
  atualizarSe: (
    userId: string,
    dados: Dados,
    agora: string,
    esperado: string,
  ) => Promise<{ linhas: number; erro: ErroBanco }>;
};

export type ResultadoGravacao =
  | { status: "ok"; atualizadoEm: string; texto: string }
  | { status: "reconhecido"; atualizadoEm: string; texto: string }
  | { status: "conflito" }
  | { status: "erro"; mensagem: string; agora: string };

/** Texto canônico do JSON (chaves ordenadas): o jsonb do Postgres reordena chaves. */
export function estavel(x: unknown): string {
  return JSON.stringify(x, (_k, v) => {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const o: Record<string, unknown> = {};
      for (const k of Object.keys(v).sort()) o[k] = (v as Dados)[k];
      return o;
    }
    return v;
  });
}

const mesmoInstante = (a: string | null, b: string | null) =>
  a !== null && b !== null && Date.parse(a) === Date.parse(b);

export async function gravarNuvem(
  banco: BancoEstado,
  userId: string,
  dados: Dados,
  base: string | null,
  opcoes: { agora?: string; tentativa?: Tentativa | null } = {},
): Promise<ResultadoGravacao> {
  const agora = opcoes.agora ?? new Date().toISOString();
  const texto = estavel(dados);
  try {
    if (base === null) {
      const { erro } = await banco.inserir(userId, dados, agora);
      if (!erro) return { status: "ok", atualizadoEm: agora, texto };
      return await recuperar(banco, userId, dados, texto, opcoes.tentativa ?? null, agora, erro.message);
    }

    const { linhas, erro } = await banco.atualizarSe(userId, dados, agora, base);
    if (erro) return { status: "erro", mensagem: erro.message, agora };
    if (linhas === 1) return { status: "ok", atualizadoEm: agora, texto };
    return await recuperar(banco, userId, dados, texto, opcoes.tentativa ?? null, agora, "conflito");
  } catch (e) {
    // Sem internet ou falha inesperada: é erro, nunca "gravou".
    return { status: "erro", mensagem: e instanceof Error ? e.message : "falha de rede", agora };
  }
}

/** A nuvem mudou (ou a insert falhou). Vê se ela já tem a gravação deste aparelho. */
async function recuperar(
  banco: BancoEstado,
  userId: string,
  dados: Dados,
  texto: string,
  tentativa: Tentativa | null,
  agora: string,
  motivo: string,
): Promise<ResultadoGravacao> {
  const atual = await banco.lerAtualizado(userId);
  if (atual.erro) return { status: "erro", mensagem: atual.erro.message, agora };
  if (!atual.atualizadoEm || !atual.dados) {
    return motivo === "conflito" ? { status: "conflito" } : { status: "erro", mensagem: motivo, agora };
  }
  const textoNuvem = estavel(atual.dados);
  // 1) a nuvem já tem exatamente o que este aparelho quer gravar
  if (textoNuvem === texto) return { status: "reconhecido", atualizadoEm: atual.atualizadoEm, texto: textoNuvem };
  // 2) a nuvem tem o que a tentativa anterior (sem resposta) mandou
  if (tentativa && mesmoInstante(atual.atualizadoEm, tentativa.agora) && textoNuvem === tentativa.texto)
    return { status: "reconhecido", atualizadoEm: atual.atualizadoEm, texto: textoNuvem };
  return { status: "conflito" };
}
