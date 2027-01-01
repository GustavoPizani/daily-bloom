// Testes do motor de sincronização com uma nuvem falsa (rede lenta, offline, resposta perdida).
// Sem navegador, sem banco real. Rodar: node src/lib/syncEngine.teste.mjs
import assert from "node:assert/strict";
import { criarSincronizador, CHAVE_COPIA_PERDIDA, CHAVE_SYNC } from "./syncEngine.ts";
import { estavel } from "./sincronizacao.ts";

const clone = (x) => JSON.parse(JSON.stringify(x));

// Nuvem falsa: uma linha, com versão (updated_at) e contagem de escritas.
function nuvem() {
  let relogio = 0;
  const s = { linha: null, escritas: 0, offline: false, respostaPerdida: 0, atrasoMs: 0, travar: null };
  const pausa = () => (s.atrasoMs ? new Promise((r) => setTimeout(r, s.atrasoMs)) : null);
  const banco = {
    async lerAtualizado() {
      await pausa();
      if (s.offline) return { atualizadoEm: null, dados: null, erro: { message: "Failed to fetch" } };
      return { atualizadoEm: s.linha?.at ?? null, dados: s.linha ? clone(s.linha.dados) : null, erro: null };
    },
    async inserir(_u, dados, agora) {
      await pausa();
      if (s.offline) throw new Error("Failed to fetch");
      if (s.linha) return { erro: { message: "duplicate key" } };
      s.linha = { at: agora, dados: clone(dados) };
      s.escritas++;
      return { erro: null };
    },
    async atualizarSe(_u, dados, agora, esperado) {
      await pausa();
      if (s.offline) throw new Error("Failed to fetch");
      if (!s.linha || s.linha.at !== esperado) return { linhas: 0, erro: null };
      if (s.travar === "antes") return new Promise(() => {}); // o app morre: nunca chega
      s.linha = { at: agora, dados: clone(dados) };
      s.escritas++;
      if (s.travar === "depois") return new Promise(() => {}); // chegou, mas a resposta nunca volta
      if (s.respostaPerdida > 0) {
        s.respostaPerdida--;
        throw new Error("resposta perdida depois de gravar");
      }
      return { linhas: 1, erro: null };
    },
  };
  const agora = () => new Date(Date.UTC(2027, 0, 1) + ++relogio * 1000).toISOString();
  return { s, banco, agora };
}

// Um aparelho: dados locais, armazenamento próprio, timers controlados pelo teste.
function aparelho(nv, { local = { itens: [] } } = {}) {
  const armazem = new Map();
  const a = { local: clone(local), armazem, avisos: 0, timers: [] };
  a.eng = criarSincronizador({
    banco: nv.banco,
    armazem: {
      ler: (k) => armazem.get(k) ?? null,
      gravar: (k, v) => armazem.set(k, v),
      apagar: (k) => armazem.delete(k),
    },
    lerDados: () => clone(a.local),
    aplicar: (d) => {
      a.local = { itens: [], ...clone(d) };
    },
    avisarPerda: () => {
      a.avisos++;
    },
    agendar: (fn, ms) => {
      const h = { fn, ms };
      a.timers.push(h);
      return h;
    },
    cancelar: (h) => {
      a.timers = a.timers.filter((x) => x !== h);
    },
    agora: nv.agora,
  });
  // Roda os timers pendentes e espera a fila esvaziar (como se o tempo tivesse passado).
  a.passar = async () => {
    const ts = a.timers;
    a.timers = [];
    for (const t of ts) t.fn();
    return a.eng.esvaziar();
  };
  a.mudar = (item) => {
    a.local.itens.push(item);
    a.eng.mudou();
  };
  return a;
}

const itens = (a) => a.local.itens;
const nuvemItens = (nv) => (nv.s.linha ? nv.s.linha.dados.itens : null);
const copiaSalva = (a) => a.armazem.get(CHAVE_COPIA_PERDIDA) ?? null;

let falhas = 0;
const casos = [];
const caso = (nome, fn) => casos.push([nome, fn]);

caso("dois toques com rede lenta: as duas mudanças chegam, sem conflito e sem cópia", async () => {
  const nv = nuvem();
  nv.s.atrasoMs = 30; // rede lenta
  const a = aparelho(nv);
  await a.eng.carregar("u"); // primeira vez: conta nova na nuvem
  await a.passar();
  nv.s.atrasoMs = 30;
  a.mudar("primeiro");
  const envio1 = a.passar(); // começa a gravar o primeiro (demora)
  a.mudar("segundo"); // toque enquanto o primeiro ainda está indo
  const envio2 = a.passar(); // o segundo espera o primeiro e vai em seguida, com a versão nova
  await envio1;
  await envio2;
  assert.deepEqual(nuvemItens(nv), ["primeiro", "segundo"]);
  assert.equal(a.avisos, 0, "não pode avisar conflito");
  assert.equal(copiaSalva(a), null, "não pode guardar cópia");
  assert.equal(a.eng.estado().pendente, false);
});

caso("abrir o app não grava nada quando a nuvem já está igual", async () => {
  const nv = nuvem();
  const a = aparelho(nv);
  await a.eng.carregar("u");
  await a.passar();
  a.mudar("x");
  await a.passar();
  const escritas = nv.s.escritas;
  const b = aparelho(nv); // abre de novo, no mesmo estado da nuvem
  b.local = clone(a.local);
  await b.eng.carregar("u");
  assert.equal(b.timers.length, 0, "não agenda gravação ao abrir");
  await b.passar();
  assert.equal(nv.s.escritas, escritas, "nenhuma escrita ao abrir");
});

caso("mudança que não altera os dados não agenda gravação", async () => {
  const nv = nuvem();
  const a = aparelho(nv);
  await a.eng.carregar("u");
  await a.passar();
  const escritas = nv.s.escritas;
  a.eng.mudou(); // nada mudou de verdade
  assert.equal(a.timers.length, 0);
  assert.equal(nv.s.escritas, escritas);
});

caso("resposta perdida: a gravação chegou, a resposta caiu; não vira conflito", async () => {
  const nv = nuvem();
  const a = aparelho(nv);
  await a.eng.carregar("u");
  await a.passar();
  nv.s.respostaPerdida = 1;
  a.mudar("chegou");
  await a.passar(); // a gravação chegou, a resposta caiu; a nova tentativa reconhece a nuvem
  assert.equal(a.avisos, 0, "não pode ser conflito");
  assert.equal(copiaSalva(a), null, "não guarda cópia");
  assert.deepEqual(nuvemItens(nv), ["chegou"]);
  assert.equal(a.eng.estado().pendente, false, "reconheceu a própria gravação");
  assert.equal(nv.s.escritas, 2, "não regrava o que já estava lá");
});

caso("resposta perdida e mudança nova antes da nova tentativa: segue sem conflito", async () => {
  const nv = nuvem();
  const a = aparelho(nv);
  await a.eng.carregar("u");
  await a.passar();
  nv.s.respostaPerdida = 1;
  a.mudar("A");
  await a.passar();
  a.mudar("B");
  await a.passar();
  assert.deepEqual(nuvemItens(nv), ["A", "B"]);
  assert.equal(a.avisos, 0);
  assert.equal(copiaSalva(a), null);
});

caso("sem internet: mudança fica no aparelho e vai quando a internet volta", async () => {
  const nv = nuvem();
  const a = aparelho(nv);
  await a.eng.carregar("u");
  await a.passar();
  nv.s.offline = true;
  a.mudar("offline");
  await a.passar();
  assert.equal(a.eng.estado().pendente, true);
  assert.deepEqual(itens(a), ["offline"], "continua no aparelho");
  assert.equal(nv.s.linha.dados.itens.length, 0, "nuvem ainda não tem");
  nv.s.offline = false;
  a.eng.tentarPendente(); // voltou a internet
  await a.eng.esvaziar();
  assert.deepEqual(nuvemItens(nv), ["offline"]);
  assert.equal(a.eng.estado().pendente, false);
});

caso("fechar o app com gravação pendente: ao abrir de novo, a mudança vai para a nuvem", async () => {
  const nv = nuvem();
  const a = aparelho(nv);
  await a.eng.carregar("u");
  await a.passar();
  nv.s.offline = true;
  a.mudar("antes de fechar");
  await a.passar();
  // "fechou": o que ficou é o armazenamento e os dados locais; abre de novo
  nv.s.offline = false;
  const b = aparelho(nv, { local: a.local });
  b.armazem = a.armazem;
  b.eng = criarSincronizador({ ...aparelhoDeps(b, nv) });
  await b.eng.carregar("u");
  assert.deepEqual(nuvemItens(nv), ["antes de fechar"], "a mudança pendente não foi descartada");
  assert.deepEqual(b.local.itens, ["antes de fechar"], "o aparelho continua com a mudança");
  assert.equal(b.avisos, 0);
});

const pausaCurta = () => new Promise((r) => setTimeout(r, 10));

// Abre o app de novo, com o que ficou no aparelho (armazenamento e dados locais).
function reabrir(a, nv) {
  const b = { local: clone(a.local), armazem: a.armazem, avisos: 0, timers: [] };
  b.eng = criarSincronizador(aparelhoDeps(b, nv));
  return b;
}

// Quatro casos de "o app morre": tem que reabrir com o dado no aparelho e na nuvem, sem conflito.
caso("(a) marcar e o app morrer antes dos 800 ms: ao reabrir, a marcação está no aparelho e na nuvem", async () => {
  const nv = nuvem();
  const a = aparelho(nv);
  await a.eng.carregar("u");
  await a.passar();
  a.mudar("marcado"); // o timer de 800 ms nunca roda: o app morre aqui
  const b = reabrir(a, nv);
  await b.eng.carregar("u");
  assert.deepEqual(b.local.itens, ["marcado"], "a marcação sumiu do aparelho");
  assert.deepEqual(nuvemItens(nv), ["marcado"], "a marcação não chegou à nuvem");
  assert.equal(b.avisos, 0, "não pode avisar conflito");
  assert.equal(copiaSalva(b), null);
});

caso("(b) o app morre com o envio sem resposta, e ele não chegou: ao reabrir, vai para a nuvem", async () => {
  const nv = nuvem();
  const a = aparelho(nv);
  await a.eng.carregar("u");
  await a.passar();
  nv.s.travar = "antes"; // o envio fica pendurado e nada é gravado
  a.mudar("envio perdido");
  for (const t of a.timers) t.fn(); // começa o envio; o app morre sem resposta
  a.timers = [];
  await pausaCurta();
  nv.s.travar = null;
  const b = reabrir(a, nv);
  await b.eng.carregar("u");
  assert.deepEqual(b.local.itens, ["envio perdido"], "a marcação sumiu do aparelho");
  assert.deepEqual(nuvemItens(nv), ["envio perdido"], "a marcação não chegou à nuvem");
  assert.equal(b.avisos, 0);
  assert.equal(copiaSalva(b), null);
});

caso("(c) o envio chegou mas a resposta se perdeu; marcam outra coisa e o app morre: ao reabrir, as duas estão", async () => {
  const nv = nuvem();
  const a = aparelho(nv);
  await a.eng.carregar("u");
  await a.passar();
  nv.s.travar = "depois"; // a nuvem grava e a resposta nunca volta
  a.mudar("X");
  for (const t of a.timers) t.fn();
  a.timers = [];
  await pausaCurta();
  nv.s.travar = null;
  a.mudar("Y"); // marcado depois do envio sem resposta; o app morre antes do timer
  const b = reabrir(a, nv);
  await b.eng.carregar("u");
  assert.deepEqual(b.local.itens, ["X", "Y"], "a marcação sumiu do aparelho");
  assert.deepEqual(nuvemItens(nv), ["X", "Y"], "a nuvem não ficou com X e Y");
  assert.equal(b.avisos, 0, "não pode avisar conflito");
  assert.equal(copiaSalva(b), null);
});

caso("(d) marcar outra coisa durante o envio e o app morrer logo depois do ok: ao reabrir, as duas estão", async () => {
  const nv = nuvem();
  nv.s.atrasoMs = 30;
  const a = aparelho(nv);
  await a.eng.carregar("u");
  await a.passar();
  a.mudar("X");
  for (const t of a.timers) t.fn(); // só o envio de X começa (sem descarregar a fila)
  a.timers = [];
  await pausaCurta(); // X já foi para a nuvem e ainda não voltou a resposta
  a.mudar("Y"); // marcado durante o envio; o timer de Y nunca roda
  await new Promise((r) => setTimeout(r, 120)); // o ok de X chega; o app morre logo depois
  assert.deepEqual(nuvemItens(nv), ["X"]);
  const b = reabrir(a, nv);
  await b.eng.carregar("u");
  assert.deepEqual(b.local.itens, ["X", "Y"], "Y sumiu do aparelho");
  assert.deepEqual(nuvemItens(nv), ["X", "Y"], "Y não chegou à nuvem");
  assert.equal(b.avisos, 0, "não pode avisar conflito");
  assert.equal(copiaSalva(b), null);
});

// Mesmas dependências de `aparelho`, para reabrir o app com o mesmo armazenamento.
function aparelhoDeps(a, nv) {
  return {
    banco: nv.banco,
    armazem: {
      ler: (k) => a.armazem.get(k) ?? null,
      gravar: (k, v) => a.armazem.set(k, v),
      apagar: (k) => a.armazem.delete(k),
    },
    lerDados: () => clone(a.local),
    aplicar: (d) => {
      a.local = { itens: [], ...clone(d) };
    },
    avisarPerda: () => {
      a.avisos++;
    },
    agendar: (fn, ms) => {
      const h = { fn, ms };
      a.timers.push(h);
      return h;
    },
    cancelar: (h) => {
      a.timers = a.timers.filter((x) => x !== h);
    },
    agora: nv.agora,
  };
}

caso("zerar e cadastrar logo em seguida: o zero chega e o cadastro depois dele", async () => {
  const nv = nuvem();
  const a = aparelho(nv);
  await a.eng.carregar("u");
  await a.passar();
  a.mudar("missao antiga");
  await a.passar();
  const r = await a.eng.zerar(() => ({ itens: [] }));
  assert.equal(r.ok, true);
  assert.deepEqual(nuvemItens(nv), []);
  assert.deepEqual(itens(a), []);
  a.mudar("missao nova"); // logo depois de zerar
  await a.passar();
  assert.deepEqual(nuvemItens(nv), ["missao nova"]);
  assert.equal(a.avisos, 0);
});

caso("zerar: com sem internet, nada muda e a tela recebe a mensagem", async () => {
  const nv = nuvem();
  const a = aparelho(nv);
  await a.eng.carregar("u");
  await a.passar();
  a.mudar("algo");
  await a.passar();
  nv.s.offline = true;
  const r = await a.eng.zerar(() => ({ itens: [] }));
  assert.equal(r.ok, false);
  assert.match(r.mensagem, /Nada foi zerado/);
  assert.deepEqual(itens(a), ["algo"], "local não zerou");
  assert.deepEqual(nuvemItens(nv), ["algo"], "nuvem não zerou");
});

caso("conflito de verdade: outro aparelho gravou; guarda cópia do que ia se perder e avisa", async () => {
  const nv = nuvem();
  const a = aparelho(nv);
  await a.eng.carregar("u");
  await a.passar();
  nv.s.offline = true;
  a.mudar("so neste aparelho");
  await a.passar(); // pendente
  nv.s.offline = false;
  // outro aparelho grava enquanto este estava offline
  const outro = aparelho(nv);
  await outro.eng.carregar("u");
  await outro.passar();
  outro.mudar("do outro");
  await outro.passar();
  // este aparelho volta
  a.eng.tentarPendente();
  await a.eng.esvaziar();
  assert.equal(a.avisos, 1, "avisa na tela");
  const copia = JSON.parse(copiaSalva(a));
  assert.deepEqual(copia.dados.itens, ["so neste aparelho"], "cópia tem o que ia se perder");
  assert.deepEqual(nuvemItens(nv), ["do outro"], "a nuvem não foi sobrescrita");
  assert.deepEqual(itens(a), ["do outro"], "aparelho baixou a nuvem, sem juntar");
});

caso("zerar com conflito: nada é zerado, cópia guardada e mensagem", async () => {
  const nv = nuvem();
  const a = aparelho(nv);
  await a.eng.carregar("u");
  await a.passar();
  a.mudar("meu");
  await a.passar();
  // outro aparelho grava depois, sem este saber
  nv.s.linha = { at: nv.agora(), dados: { itens: ["do outro"] } };
  const r = await a.eng.zerar(() => ({ itens: [] }));
  assert.equal(r.ok, false);
  assert.match(r.mensagem, /Outro aparelho/);
  assert.deepEqual(nuvemItens(nv), ["do outro"]);
  assert.ok(copiaSalva(a));
});

caso("sair: apaga só o estado de sincronização; a sessão caindo (pausar) não apaga nada", async () => {
  const nv = nuvem();
  const a = aparelho(nv);
  await a.eng.carregar("u");
  await a.passar();
  nv.s.offline = true;
  a.mudar("pendente");
  await a.passar();
  a.eng.pausar();
  assert.ok(a.armazem.get(CHAVE_SYNC), "pausar não apaga a pendência");
  assert.deepEqual(itens(a), ["pendente"]);
});

caso("estável: mesma estrutura com chaves em outra ordem é igual", () => {
  assert.equal(estavel({ b: 1, a: { d: 2, c: 3 } }), estavel({ a: { c: 3, d: 2 }, b: 1 }));
});

for (const [nome, fn] of casos) {
  try {
    await fn();
    console.log("ok  -", nome);
  } catch (e) {
    falhas++;
    console.log("FALHOU -", nome, "\n   ", e.message);
  }
}
if (falhas) {
  console.log(`\n${falhas} de ${casos.length} falharam.`);
  process.exit(1);
}
console.log(`\nTodos os ${casos.length} testes passaram.`);
