// Sessão de treino em andamento: lista de exercícios, séries feitas e regras de edição.
// Lógica pura (sem React e sem navegador). Testada em src/lib/treinoSessao.teste.mjs.
//
// Regras centrais:
// - Cada item da sessão tem um id próprio. As séries ficam ligadas ao id, não à posição.
// - Remover ou trocar um exercício com séries feitas só o tira da lista (ativo = false).
//   As séries continuam guardadas e entram no resumo do fim do treino.
// - Nada aqui altera a ficha. Quem decide gravar na ficha é quem chama (paraFicha).

// Mesma forma da configuração da ficha (ExerciseConfig): a progressão precisa ir junto para a meta não mudar.
export type ConfigItem = {
  targetSets: number;
  targetReps: number;
  restSeconds: number;
  repMin?: number;
  progression?: "off" | "linear" | "double";
  increment?: number;
};
export type SerieFeita = { reps: number; load: number };
export type TelaSessao = "painel" | "lista" | "exercicio" | "editar";
export type ItemSessao = { id: string; nome: string; config: ConfigItem; ativo: boolean };

export type Sessao = {
  templateId: string;
  sessionStartMs: number;
  itens: ItemSessao[];
  feitas: Record<string, SerieFeita[]>; // chave: id do item
  itemAtualId: string | null;
  tela: TelaSessao;
  restEndsAt: number | null;
};

export const CONFIG_PADRAO: ConfigItem = { targetSets: 3, targetReps: 12, restSeconds: 90 };

type Gerador = () => string;
const geradorPadrao: Gerador = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

const normaliza = (nome: string) => nome.trim().toLocaleLowerCase("pt-BR");

export function novoItem(nome: string, config: ConfigItem = CONFIG_PADRAO, gerar: Gerador = geradorPadrao): ItemSessao {
  return { id: gerar(), nome, config: { ...config }, ativo: true };
}

// Começa a sessão a partir da ficha. Metas vêm da ficha; faltando alguma, usa o padrão.
export function sessaoDeFicha(
  tpl: { id: string; exercises: string[]; configs?: Record<string, Partial<ConfigItem>> },
  sessionStartMs: number,
  gerar: Gerador = geradorPadrao,
): Sessao {
  const itens = tpl.exercises.map((nome) => novoItem(nome, configDe(tpl.configs?.[nome]), gerar));
  return {
    templateId: tpl.id,
    sessionStartMs,
    itens,
    feitas: {},
    itemAtualId: itens[0]?.id ?? null,
    tela: "lista",
    restEndsAt: null,
  };
}

function configDe(c: Partial<ConfigItem> | undefined): ConfigItem {
  return {
    ...(c ?? {}),
    targetSets: c?.targetSets ?? CONFIG_PADRAO.targetSets,
    targetReps: c?.targetReps ?? CONFIG_PADRAO.targetReps,
    restSeconds: c?.restSeconds ?? CONFIG_PADRAO.restSeconds,
  };
}

// Versão 1 do treino salvo: séries por posição (allSets[i]) e sem nomes.
// Os nomes vêm da ficha atual. Ids fixos ("v1-i") para a migração ser sempre a mesma.
export function migrarV1(
  v1: { templateId: string; sessionStartMs: number; exIdx: number; allSets: Record<string, SerieFeita[]>; restEndsAt: number | null },
  tpl: { id: string; exercises: string[]; configs?: Record<string, Partial<ConfigItem>> },
): Sessao {
  const itens: ItemSessao[] = tpl.exercises.map((nome, i) => ({
    id: `v1-${i}`,
    nome,
    config: configDe(tpl.configs?.[nome]),
    ativo: true,
  }));
  const feitas: Record<string, SerieFeita[]> = {};
  itens.forEach((item, i) => {
    const sets = v1.allSets[String(i)];
    if (Array.isArray(sets) && sets.length > 0) feitas[item.id] = sets.map((s) => ({ reps: s.reps, load: s.load }));
  });
  return {
    templateId: v1.templateId,
    sessionStartMs: v1.sessionStartMs,
    itens,
    feitas,
    itemAtualId: itens[v1.exIdx]?.id ?? itens[0]?.id ?? null,
    tela: "exercicio",
    restEndsAt: v1.restEndsAt,
  };
}

// ── leitura ────────────────────────────────────────────────────────────────────

export const ativos = (s: Sessao) => s.itens.filter((i) => i.ativo);
export const seriesDo = (s: Sessao, id: string) => s.feitas[id] ?? [];
export const itemPorId = (s: Sessao, id: string | null) => (id ? s.itens.find((i) => i.id === id) : undefined);

export function progresso(s: Sessao, item: ItemSessao): { feitas: number; alvo: number; pct: number } {
  const feitas = seriesDo(s, item.id).length;
  const alvo = item.config.targetSets;
  const pct = alvo > 0 ? Math.min(100, Math.round((feitas / alvo) * 100)) : feitas > 0 ? 100 : 0;
  return { feitas, alvo, pct };
}

// Valores iniciais dos campos de carga e repetições ao abrir um exercício.
// Com série feita nele, mostra a última (para não perder o que foi digitado).
// Sem série, mostra a meta. Carga zero deixa o campo vazio.
export function camposIniciais(
  feitas: SerieFeita[],
  meta: { load: number; reps: number },
): { carga: string; reps: string } {
  const ultima = feitas[feitas.length - 1];
  const carga = ultima ? ultima.load : meta.load;
  const reps = ultima ? ultima.reps : meta.reps;
  return { carga: carga > 0 ? String(carga) : "", reps: String(reps) };
}

// Percentual do treino inteiro, só com os exercícios da lista.
export function progressoTotal(s: Sessao): number {
  const lista = ativos(s);
  const alvo = lista.reduce((a, i) => a + i.config.targetSets, 0);
  if (alvo <= 0) return 0;
  const feitas = lista.reduce((a, i) => a + Math.min(seriesDo(s, i.id).length, i.config.targetSets), 0);
  return Math.round((feitas / alvo) * 100);
}

// Quantas séries faltam nos exercícios da lista (para o aviso ao terminar).
export function seriesFaltando(s: Sessao): number {
  return ativos(s).reduce((a, i) => a + Math.max(0, i.config.targetSets - seriesDo(s, i.id).length), 0);
}

// Vizinho na lista de exercícios ativos ("dir" = -1 ou 1). Null se não existe.
export function vizinho(s: Sessao, id: string, dir: -1 | 1): string | null {
  const lista = ativos(s);
  const k = lista.findIndex((i) => i.id === id);
  const alvo = lista[k + dir];
  return k >= 0 && alvo ? alvo.id : null;
}

// ── navegação ──────────────────────────────────────────────────────────────────

export function irParaTela(s: Sessao, tela: TelaSessao): Sessao {
  return s.tela === tela ? s : { ...s, tela };
}

export function abrirExercicio(s: Sessao, id: string): Sessao {
  return { ...s, itemAtualId: id, tela: "exercicio" };
}

// ── edição (sempre devolve uma sessão nova) ───────────────────────────────────

// Nova ordem dos exercícios ativos. Os inativos ficam nas mesmas posições do array.
export function reordenar(s: Sessao, idsAtivos: string[]): Sessao {
  const atuais = ativos(s);
  const mapa = new Map(atuais.map((i) => [i.id, i]));
  if (idsAtivos.length !== atuais.length || idsAtivos.some((id) => !mapa.has(id))) return s;
  const slots = s.itens.map((i, pos) => (i.ativo ? pos : -1)).filter((pos) => pos >= 0);
  const novos = s.itens.slice();
  slots.forEach((pos, k) => {
    novos[pos] = mapa.get(idsAtivos[k])!;
  });
  return { ...s, itens: novos };
}

// Sobe ou desce um exercício da lista (alternativa ao arrastar).
export function mover(s: Sessao, id: string, dir: -1 | 1): Sessao {
  const ids = ativos(s).map((i) => i.id);
  const k = ids.indexOf(id);
  const j = k + dir;
  if (k < 0 || j < 0 || j >= ids.length) return s;
  [ids[k], ids[j]] = [ids[j], ids[k]];
  return reordenar(s, ids);
}

export type ResultadoEdicao = { sessao: Sessao; erro?: undefined } | { sessao?: undefined; erro: string };

// Tira o exercício da lista. Não deixa a lista vazia. Com séries feitas, guarda as séries.
export function remover(s: Sessao, id: string): ResultadoEdicao {
  if (ativos(s).length <= 1) return { erro: "A lista não pode ficar vazia." };
  const idx = s.itens.findIndex((i) => i.id === id);
  if (idx < 0) return { sessao: s };
  const temSeries = seriesDo(s, id).length > 0;
  const itens = temSeries
    ? s.itens.map((i, k) => (k === idx ? { ...i, ativo: false } : i))
    : s.itens.filter((_, k) => k !== idx);
  let itemAtualId = s.itemAtualId;
  if (itemAtualId === id) itemAtualId = ativos({ ...s, itens })[0]?.id ?? null;
  return { sessao: { ...s, itens, itemAtualId } };
}

// Troca um exercício por outro no mesmo lugar. Mantém séries, reps e descanso.
// As séries feitas do antigo ficam registradas nele.
export function trocar(s: Sessao, id: string, nome: string, gerar: Gerador = geradorPadrao): ResultadoEdicao {
  if (ativos(s).some((i) => normaliza(i.nome) === normaliza(nome))) return { erro: "Esse exercício já está na lista." };
  const idx = s.itens.findIndex((i) => i.id === id);
  if (idx < 0) return { erro: "Exercício não encontrado." };
  const antigo = s.itens[idx];
  const novo = novoItem(nome, antigo.config, gerar);
  const temSeries = seriesDo(s, id).length > 0;
  const itens = temSeries
    ? [
        ...s.itens.slice(0, idx),
        { ...antigo, ativo: false },
        novo,
        ...s.itens.slice(idx + 1),
      ]
    : s.itens.map((i, k) => (k === idx ? novo : i));
  const itemAtualId = s.itemAtualId === id ? novo.id : s.itemAtualId;
  return { sessao: { ...s, itens, itemAtualId } };
}

// Adiciona exercícios no fim da lista, sem repetir nomes já ativos nem duplicar na própria escolha.
export function adicionar(s: Sessao, nomes: string[], gerar: Gerador = geradorPadrao): Sessao {
  const vistos = new Set(ativos(s).map((i) => normaliza(i.nome)));
  const novos: ItemSessao[] = [];
  for (const nome of nomes) {
    const chave = normaliza(nome);
    if (!chave || vistos.has(chave)) continue;
    vistos.add(chave);
    novos.push(novoItem(nome, CONFIG_PADRAO, gerar));
  }
  if (novos.length === 0) return s;
  return { ...s, itens: [...s.itens, ...novos], itemAtualId: s.itemAtualId ?? novos[0].id };
}

// ── fim do treino e ficha ──────────────────────────────────────────────────────

// O que vai para o histórico: todo exercício com séries, na ordem da sessão (inclusive os tirados da lista).
// Um exercício que foi tirado e depois colocado de novo vira um registro só, com as séries de todas as vezes.
export function resumoFinal(s: Sessao): { nome: string; sets: SerieFeita[] }[] {
  const porNome = new Map<string, SerieFeita[]>();
  for (const i of s.itens) {
    const sets = seriesDo(s, i.id);
    if (sets.length === 0) continue;
    porNome.set(i.nome, [...(porNome.get(i.nome) ?? []), ...sets]);
  }
  return [...porNome.entries()].map(([nome, sets]) => ({ nome, sets }));
}

// Ficha nova a partir da lista atual. Só é usada quando a pessoa escolhe "Na ficha também".
export function paraFicha(s: Sessao): { exercises: string[]; configs: Record<string, ConfigItem> } {
  const configs: Record<string, ConfigItem> = {};
  const exercises = ativos(s).map((i) => {
    configs[i.nome] = { ...i.config };
    return i.nome;
  });
  return { exercises, configs };
}

// ── aviso do fim do descanso ──────────────────────────────────────────────────

// Avisa uma vez por descanso. "marcadoPara" é o horário do último aviso já feito.
export function deveAvisarFimDescanso(x: { restEndsAt: number | null; agora: number; marcadoPara: number | null }): boolean {
  return x.restEndsAt !== null && x.agora >= x.restEndsAt && x.marcadoPara !== x.restEndsAt;
}

// ── validação do que foi lido do aparelho ──────────────────────────────────────

const TELAS: TelaSessao[] = ["painel", "lista", "exercicio", "editar"];

export function sessaoValida(x: unknown): x is Sessao {
  if (!x || typeof x !== "object") return false;
  const s = x as Sessao;
  return (
    typeof s.templateId === "string" &&
    typeof s.sessionStartMs === "number" &&
    Array.isArray(s.itens) &&
    s.itens.every((i) => i && typeof i.id === "string" && typeof i.nome === "string" && typeof i.ativo === "boolean" && i.config) &&
    s.feitas !== null &&
    typeof s.feitas === "object" &&
    TELAS.includes(s.tela)
  );
}
