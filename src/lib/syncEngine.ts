// Motor de sincronização com a nuvem (app_state). Lógica sem React e sem Supabase direto:
// as dependências (banco, armazenamento, estado) entram por parâmetro, para poder testar.
//
// Regras:
// - Uma gravação por vez (fila). Mudança no meio espera e vai em seguida, com a versão nova.
// - Grava só quando os dados mudaram de verdade. Abrir o app não grava nada.
// - Marcou: fica pendente no aparelho na hora (salvo), antes de qualquer envio.
// - Antes de enviar, guarda o envio (hora e texto). Se a resposta se perder, reconhece pela nuvem.
// - Erro de rede: fica pendente no aparelho e tenta de novo (15 s, ao voltar a internet, ou ao abrir).
// - Conflito de verdade: guarda cópia local do que ia se perder, avisa, e só então baixa a nuvem.

import { estavel, gravarNuvem, type BancoEstado, type Dados, type ResultadoGravacao, type Tentativa } from "./sincronizacao.ts";

export type Armazem = {
  ler: (chave: string) => string | null;
  gravar: (chave: string, valor: string) => void;
  apagar: (chave: string) => void;
};

export type ResultadoEscrita = { ok: boolean; mensagem: string };

export const CHAVE_SYNC = "reset-sync";
export const CHAVE_COPIA_PERDIDA = "reset-copia-perdida";
const ATRASO_MUDANCA_MS = 800;
const ATRASO_TENTATIVA_MS = 15_000;
const LIMITE_TENTATIVAS = 5;

type SalvoSync = {
  userId: string;
  base: string | null;
  baseTexto: string | null;
  pendente: boolean;
  tentativas: Tentativa[];
};
// Versão anterior (uma tentativa só) ainda pode estar salva no aparelho.
type SalvoLido = Partial<SalvoSync> & { userId: string; tentativa?: Tentativa | null };

const mesmoInstante = (a: string | null, b: string | null) =>
  a !== null && b !== null && Date.parse(a) === Date.parse(b);

const tentativasDe = (s: SalvoLido): Tentativa[] =>
  Array.isArray(s.tentativas) ? s.tentativas : s.tentativa ? [s.tentativa] : [];

export function criarSincronizador(dep: {
  banco: BancoEstado;
  armazem: Armazem;
  /** Dados da nuvem a partir do estado local atual. */
  lerDados: () => Dados;
  /** Põe dados (já completos) no estado local. */
  aplicar: (dados: Dados) => void;
  avisarPerda: () => void;
  agendar: (fn: () => void, ms: number) => unknown;
  cancelar: (h: unknown) => void;
  agora?: () => string;
}) {
  let ativo = false;
  let uid: string | null = null;
  let base: string | null = null; // updated_at da nuvem que este aparelho conhece
  let baseTexto: string | null = null; // conteúdo que este aparelho sabe estar na nuvem
  let pendente = false; // há mudança que ainda não foi confirmada pela nuvem
  let tentativas: Tentativa[] = []; // envios sem resposta confirmada
  let aplicando = false; // evita que aplicar dados da nuvem conte como mudança
  let fila: Promise<unknown> = Promise.resolve();
  let timerMudanca: unknown = null;
  let timerTentativa: unknown = null;

  const enfileirar = <T>(fn: () => Promise<T>): Promise<T> => {
    const p = fila.then(fn);
    fila = p.catch(() => {});
    return p;
  };

  const salvar = () => {
    if (!uid) return;
    const salvo: SalvoSync = { userId: uid, base, baseTexto, pendente, tentativas };
    dep.armazem.gravar(CHAVE_SYNC, JSON.stringify(salvo));
  };

  const lerSalvo = (): SalvoLido | null => {
    try {
      const x = JSON.parse(dep.armazem.ler(CHAVE_SYNC) ?? "null");
      return x && typeof x.userId === "string" ? (x as SalvoLido) : null;
    } catch {
      return null;
    }
  };

  const agendarTentativa = () => {
    if (timerTentativa) dep.cancelar(timerTentativa);
    timerTentativa = dep.agendar(() => {
      timerTentativa = null;
      void enfileirar(executar);
    }, ATRASO_TENTATIVA_MS);
  };

  const agendarMudanca = () => {
    if (timerMudanca) dep.cancelar(timerMudanca);
    timerMudanca = dep.agendar(() => {
      timerMudanca = null;
      void enfileirar(executar);
    }, ATRASO_MUDANCA_MS);
  };

  const aplicarNoLocal = (dados: Dados) => {
    aplicando = true;
    try {
      dep.aplicar(dados);
    } finally {
      aplicando = false;
    }
  };

  /** Envia. Antes, guarda o envio (hora e texto) para reconhecer a gravação se a resposta se perder. */
  function enviar(dados: Dados, texto: string): Promise<ResultadoGravacao> {
    const agora = dep.agora?.() ?? new Date().toISOString();
    tentativas = [...tentativas, { agora, texto }].slice(-LIMITE_TENTATIVAS);
    salvar();
    return gravarNuvem(dep.banco, uid as string, dados, base, { agora, tentativas });
  }

  /** Guarda cópia do que está no aparelho agora, avisa e baixa a nuvem. Nada é juntado automaticamente. */
  async function resolverConflito() {
    dep.armazem.gravar(CHAVE_COPIA_PERDIDA, JSON.stringify({ salvoEm: new Date().toISOString(), dados: dep.lerDados() }));
    dep.avisarPerda();
    const linha = await dep.banco.lerAtualizado(uid as string);
    if (linha.erro) {
      // Sem resposta agora: continua pendente e tenta de novo depois.
      pendente = true;
      salvar();
      agendarTentativa();
      return;
    }
    puxarDe(linha.atualizadoEm, linha.dados);
  }

  /** Aplica uma versão da nuvem no local e marca o aparelho como sincronizado com ela. */
  function puxarDe(atualizadoEm: string | null, dados: Dados | null) {
    if (!atualizadoEm) {
      // Nuvem vazia: o que está aqui vai para a nuvem (primeira gravação).
      base = null;
      baseTexto = null;
      pendente = true;
      tentativas = [];
      salvar();
      return;
    }
    aplicarNoLocal(dados ?? {});
    base = atualizadoEm;
    baseTexto = estavel(dep.lerDados());
    pendente = false;
    tentativas = [];
    salvar();
  }

  async function tratar(r: ResultadoGravacao): Promise<void> {
    if (r.status === "ok" || r.status === "reconhecido") {
      base = r.atualizadoEm;
      baseTexto = r.texto;
      tentativas = [];
      // Só fica sem pendência se o que está no aparelho é exatamente o que foi gravado.
      pendente = estavel(dep.lerDados()) !== r.texto;
      salvar();
      if (pendente) agendarMudanca(); // mudou durante o envio: vai em seguida, já salvo como pendente
      return;
    }
    if (r.status === "erro") {
      pendente = true;
      salvar();
      agendarTentativa();
      return;
    }
    return resolverConflito();
  }

  async function executar(): Promise<void> {
    if (!ativo || !uid) return;
    const dados = dep.lerDados();
    const texto = estavel(dados);
    if (!pendente && texto === baseTexto) return;
    await tratar(await enviar(dados, texto));
  }

  /** Escrita imediata usada por "Zerar" e "Restaurar": só aplica se a nuvem gravar. */
  function escrever(transformar: (atual: Dados) => Dados, acao: "zerado" | "alterado"): Promise<ResultadoEscrita> {
    return enfileirar(async () => {
      const nada = `Nada foi ${acao}.`;
      if (!ativo || !uid) return { ok: false, mensagem: `Aguarde a sincronização terminar e tente de novo. ${nada}` };
      const atual = dep.lerDados();
      const novo = transformar(atual);
      const texto = estavel(novo);
      let r = await enviar(novo, texto);
      if (r.status === "reconhecido") {
        if (r.texto === texto) {
          r = { status: "ok", atualizadoEm: r.atualizadoEm, texto };
        } else {
          // A nuvem tem um envio anterior, não este: segue da versão dela.
          base = r.atualizadoEm;
          r = await enviar(novo, texto);
        }
      }
      if (r.status === "ok") {
        if (estavel(dep.lerDados()) !== estavel(atual)) {
          // Mudou no aparelho enquanto ia à nuvem: guarda cópia antes de substituir.
          dep.armazem.gravar(CHAVE_COPIA_PERDIDA, JSON.stringify({ salvoEm: new Date().toISOString(), dados: dep.lerDados() }));
          dep.avisarPerda();
        }
        base = r.atualizadoEm;
        aplicarNoLocal(novo);
        baseTexto = estavel(dep.lerDados());
        pendente = false;
        tentativas = [];
        salvar();
        return { ok: true, mensagem: "" };
      }
      if (r.status === "conflito") {
        await resolverConflito();
        return {
          ok: false,
          mensagem: `Outro aparelho gravou dados agora. ${nada} Os dados da nuvem foram carregados; confira e tente de novo.`,
        };
      }
      if (r.status === "erro") return { ok: false, mensagem: `Sem conexão ou falha ao gravar. ${nada}` };
      return { ok: false, mensagem: nada };
    });
  }

  /** Abre a conta: decide entre o que está no aparelho (pendente) e o que está na nuvem. */
  async function carregar(userId: string): Promise<void> {
    uid = userId;
    const salvo = lerSalvo();
    const pendenteDeOutraConta = !!salvo && salvo.userId !== userId && salvo.pendente === true;
    const linha = await dep.banco.lerAtualizado(userId);
    const mesmoSalvo = salvo && salvo.userId === userId ? salvo : null;

    if (linha.erro) {
      // Sem internet ao abrir: usa o que está salvo e tenta de novo depois.
      base = mesmoSalvo?.base ?? null;
      baseTexto = mesmoSalvo?.baseTexto ?? null;
      pendente = mesmoSalvo?.pendente === true;
      tentativas = mesmoSalvo ? tentativasDe(mesmoSalvo) : [];
      ativo = true;
      salvar();
      if (pendente) agendarTentativa();
      return;
    }

    if (pendenteDeOutraConta) {
      // Mudança de outra conta que nunca chegou à nuvem: guarda cópia antes de trocar.
      dep.armazem.gravar(CHAVE_COPIA_PERDIDA, JSON.stringify({ salvoEm: new Date().toISOString(), dados: dep.lerDados() }));
      dep.avisarPerda();
    }

    if (!mesmoSalvo?.pendente) {
      ativo = true;
      if (!linha.atualizadoEm) {
        // Conta nova na nuvem: começa do zero e envia.
        aplicarNoLocal({ onboarded: false });
        base = null;
        baseTexto = null;
        pendente = true;
        tentativas = [];
        salvar();
        await executar();
        return;
      }
      puxarDe(linha.atualizadoEm, linha.dados);
      return;
    }

    // Havia mudança pendente neste aparelho (ex.: rede caiu ou o app fechou antes de gravar).
    base = mesmoSalvo.base ?? null;
    baseTexto = mesmoSalvo.baseTexto ?? null;
    tentativas = tentativasDe(mesmoSalvo);
    pendente = true;
    ativo = true;
    const texto = estavel(dep.lerDados());
    const textoNuvem = estavel(linha.dados ?? {});
    if (!linha.atualizadoEm) {
      base = null;
    } else if (textoNuvem === texto) {
      base = linha.atualizadoEm; // a gravação pendente já está na nuvem
      baseTexto = textoNuvem;
      pendente = false;
      tentativas = [];
    } else if (mesmoInstante(base, linha.atualizadoEm)) {
      // nada mudou na nuvem desde o último que este aparelho viu: a mudança local segue
    } else if (tentativas.some((x) => mesmoInstante(linha.atualizadoEm, x.agora) && textoNuvem === x.texto)) {
      base = linha.atualizadoEm; // um envio anterior tinha chegado; só falta mandar o que mudou depois
      tentativas = [];
    } else {
      await resolverConflito();
      return;
    }
    salvar();
    if (pendente) await executar();
  }

  return {
    /** Abre a conta (login, sessão restaurada). Não grava nada se a nuvem já estiver igual. */
    carregar(userId: string): Promise<void> {
      return enfileirar(() => carregar(userId));
    },
    /** Chamado a cada mudança no estado local. Marca pendente e salva já; o envio vai depois. */
    mudou() {
      if (!ativo || aplicando || !uid) return;
      if (!pendente && estavel(dep.lerDados()) === baseTexto) return;
      pendente = true;
      salvar();
      agendarMudanca();
    },
    /** Tenta de novo quando há pendência (internet voltou, app voltou a ficar visível). */
    tentarPendente() {
      if (ativo && pendente) void enfileirar(executar);
    },
    /** Ao sair do app: manda o que estiver pendente agora (melhor esforço). */
    descarregar() {
      if (ativo && (pendente || estavel(dep.lerDados()) !== baseTexto)) void enfileirar(executar);
    },
    zerar(transformar: (atual: Dados) => Dados): Promise<ResultadoEscrita> {
      return escrever(transformar, "zerado");
    },
    restaurar(transformar: (atual: Dados) => Dados): Promise<ResultadoEscrita> {
      return escrever(transformar, "alterado");
    },
    /** Manda o que estiver pendente agora. Devolve true se ainda ficou pendente (ex.: sem internet). */
    esvaziar(): Promise<boolean> {
      return enfileirar(async () => {
        await executar();
        return pendente;
      });
    },
    /** Para de sincronizar sem apagar nada (sessão caiu sozinha). */
    pausar() {
      ativo = false;
      if (timerMudanca) dep.cancelar(timerMudanca);
      if (timerTentativa) dep.cancelar(timerTentativa);
      timerMudanca = null;
      timerTentativa = null;
    },
    /** Saiu da conta: esquece o estado de sincronização deste aparelho. */
    sair() {
      ativo = false;
      uid = null;
      base = null;
      baseTexto = null;
      pendente = false;
      tentativas = [];
      if (timerMudanca) dep.cancelar(timerMudanca);
      if (timerTentativa) dep.cancelar(timerTentativa);
      timerMudanca = null;
      timerTentativa = null;
      dep.armazem.apagar(CHAVE_SYNC);
    },
    estado() {
      return { base, pendente, tentativas };
    },
  };
}
