// Testes da lógica da sessão de treino (sem navegador, sem banco).
// Rodar: node src/lib/treinoSessao.teste.mjs
import assert from "node:assert/strict";
import {
  sessaoDeFicha,
  migrarV1,
  progresso,
  progressoTotal,
  seriesFaltando,
  vizinho,
  reordenar,
  mover,
  remover,
  trocar,
  adicionar,
  resumoFinal,
  paraFicha,
  deveAvisarFimDescanso,
  sessaoValida,
  ativos,
  seriesDo,
  camposIniciais,
} from "./treinoSessao.ts";

let falhas = 0;
const casos = [];
function caso(nome, fn) {
  casos.push([nome, fn]);
}

// Gerador determinístico para os ids nos testes. Um único contador para o arquivo inteiro,
// para que ids criados em chamadas diferentes nunca colidam.
let contadorIds = 0;
function geradorSequencial() {
  return () => `id${++contadorIds}`;
}

const ficha = () => ({
  id: "ficha-peito",
  exercises: ["Supino", "Crucifixo", "Tríceps"],
  configs: {
    Supino: { targetSets: 4, targetReps: 8, restSeconds: 120 },
    Crucifixo: { targetSets: 3, targetReps: 12, restSeconds: 60 },
  },
});

const serie = (reps, load) => ({ reps, load });

caso("ficha vira lista com ids únicos e metas da ficha (Tríceps usa o padrão)", () => {
  const s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  assert.equal(s.itens.length, 3);
  assert.equal(new Set(s.itens.map((i) => i.id)).size, 3);
  assert.deepEqual(s.itens[0].config, { targetSets: 4, targetReps: 8, restSeconds: 120 });
  assert.deepEqual(s.itens[2].config, { targetSets: 3, targetReps: 12, restSeconds: 90 });
  assert.equal(s.tela, "lista");
  assert.equal(s.itemAtualId, s.itens[0].id);
});

caso("voltar e continuar: a sessão sobrevive a JSON com séries e tela", () => {
  let s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  s = { ...s, feitas: { [s.itens[0].id]: [serie(8, 40), serie(8, 42)] }, tela: "lista", restEndsAt: 5000 };
  const lido = JSON.parse(JSON.stringify(s));
  assert.ok(sessaoValida(lido));
  assert.deepEqual(lido, s);
});

caso("recarregar em cada tela: tela e item atual voltam iguais", () => {
  const base = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  for (const tela of ["painel", "lista", "exercicio", "editar"]) {
    const s = { ...base, tela, itemAtualId: base.itens[1].id };
    const lido = JSON.parse(JSON.stringify(s));
    assert.equal(lido.tela, tela);
    assert.equal(lido.itemAtualId, base.itens[1].id);
  }
});

caso("mudar ordem mantém séries ligadas ao exercício (não à posição)", () => {
  let s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  const [sup, cru, tri] = s.itens.map((i) => i.id);
  s = { ...s, feitas: { [sup]: [serie(8, 40)] } };
  s = mover(s, sup, 1);
  assert.deepEqual(ativos(s).map((i) => i.id), [cru, sup, tri]);
  assert.equal(seriesDo(s, sup).length, 1);
  assert.equal(seriesDo(s, cru).length, 0);
});

caso("subir no topo e descer no fim não mudam nada", () => {
  const s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  assert.equal(mover(s, s.itens[0].id, -1), s);
  assert.equal(mover(s, s.itens[2].id, 1), s);
});

caso("reordenar com lista que não bate devolve a sessão igual", () => {
  const s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  assert.equal(reordenar(s, ["x", "y", "z"]), s);
});

caso("remover exercício sem séries tira da lista", () => {
  const s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  const r = remover(s, s.itens[1].id);
  assert.equal(r.erro, undefined);
  assert.equal(ativos(r.sessao).length, 2);
  assert.equal(r.sessao.itens.length, 2);
});

caso("remover exercício com série feita: sai da lista, mas as séries vão para o resumo", () => {
  let s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  const crucifixo = s.itens[1].id;
  s = { ...s, feitas: { [crucifixo]: [serie(12, 10)] } };
  const r = remover(s, crucifixo);
  assert.equal(ativos(r.sessao).length, 2);
  const resumo = resumoFinal(r.sessao);
  assert.deepEqual(resumo, [{ nome: "Crucifixo", sets: [serie(12, 10)] }]);
});

caso("a lista não pode ficar vazia", () => {
  const s = sessaoDeFicha({ id: "x", exercises: ["Supino"] }, 1000, geradorSequencial());
  const r = remover(s, s.itens[0].id);
  assert.equal(r.sessao, undefined);
  assert.match(r.erro, /não pode ficar vazia/);
});

caso("trocar sem séries: põe o novo no mesmo lugar e mantém séries, reps e descanso", () => {
  const s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  const antigo = s.itens[1];
  const r = trocar(s, antigo.id, "Supino inclinado", geradorSequencial());
  assert.equal(r.erro, undefined);
  const novo = r.sessao.itens[1];
  assert.equal(novo.nome, "Supino inclinado");
  assert.deepEqual(novo.config, antigo.config);
  assert.equal(r.sessao.itens.length, 3);
});

caso("trocar com séries feitas: as séries ficam no exercício antigo e o novo entra logo depois", () => {
  let s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  const antigo = s.itens[1];
  s = { ...s, feitas: { [antigo.id]: [serie(12, 10), serie(11, 10)] }, itemAtualId: antigo.id };
  const r = trocar(s, antigo.id, "Peck deck", geradorSequencial());
  const nomes = r.sessao.itens.map((i) => i.nome);
  assert.deepEqual(nomes, ["Supino", "Crucifixo", "Peck deck", "Tríceps"]);
  assert.equal(r.sessao.itens[1].ativo, false);
  assert.equal(r.sessao.itemAtualId, r.sessao.itens[2].id);
  assert.deepEqual(resumoFinal(r.sessao), [{ nome: "Crucifixo", sets: [serie(12, 10), serie(11, 10)] }]);
});

caso("trocar para exercício que já está na lista é recusado (sem repetir)", () => {
  const s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  const r = trocar(s, s.itens[1].id, "  supino ", geradorSequencial());
  assert.match(r.erro, /já está na lista/);
});

caso("adicionar: não repete exercício já ativo nem duplica a própria escolha", () => {
  const s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  const t = adicionar(s, ["Supino", "Voador", "Voador", "Crucifixo", "Remada"], geradorSequencial());
  assert.deepEqual(ativos(t).map((i) => i.nome), ["Supino", "Crucifixo", "Tríceps", "Voador", "Remada"]);
});

caso("terminar depois de editar: o resumo tem o que foi feito e nada do que não foi", () => {
  let s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  const [sup, cru, tri] = s.itens.map((i) => i.id);
  s = { ...s, feitas: { [sup]: [serie(8, 40)], [tri]: [] } };
  s = adicionar(s, ["Voador"], geradorSequencial());
  const r = remover(s, tri);
  const resumo = resumoFinal(r.sessao);
  assert.deepEqual(resumo.map((e) => e.nome), ["Supino"]);
  assert.equal(seriesFaltando(r.sessao) > 0, true);
});

caso("'Só hoje' não muda a ficha: edições da sessão não tocam o objeto da ficha", () => {
  const tpl = ficha();
  const antes = JSON.stringify(tpl);
  let s = sessaoDeFicha(tpl, 1000, geradorSequencial());
  s = adicionar(s, ["Voador"], geradorSequencial());
  s = remover(s, s.itens[0].id).sessao;
  assert.equal(JSON.stringify(tpl), antes);
});

caso("'Na ficha também' gera só a lista ativa com as metas", () => {
  let s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  s = remover(s, s.itens[1].id).sessao;
  const f = paraFicha(s);
  assert.deepEqual(f.exercises, ["Supino", "Tríceps"]);
  assert.deepEqual(Object.keys(f.configs), ["Supino", "Tríceps"]);
  assert.equal(f.configs.Supino.targetSets, 4);
});

caso("versão 1 migra: séries por posição viram séries por id, sem perder nada", () => {
  const v1 = {
    templateId: "ficha-peito",
    sessionStartMs: 1000,
    exIdx: 1,
    allSets: { "0": [serie(8, 40), serie(8, 41)], "1": [serie(12, 10)] },
    restEndsAt: 9000,
  };
  const s = migrarV1(v1, ficha());
  assert.ok(sessaoValida(s));
  assert.equal(s.itens[0].id, "v1-0");
  assert.equal(seriesDo(s, "v1-0").length, 2);
  assert.equal(seriesDo(s, "v1-1").length, 1);
  assert.equal(s.itemAtualId, "v1-1");
  assert.equal(s.restEndsAt, 9000);
  assert.equal(s.tela, "exercicio");
  assert.equal(s.itens[0].config.targetSets, 4);
});

caso("progresso por exercício e total só conta a lista ativa", () => {
  let s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  const [sup, cru] = s.itens.map((i) => i.id);
  s = { ...s, feitas: { [sup]: [serie(8, 40), serie(8, 40)], [cru]: [serie(12, 10), serie(12, 10), serie(12, 10), serie(12, 10)] } };
  assert.deepEqual(progresso(s, s.itens[0]), { feitas: 2, alvo: 4, pct: 50 });
  assert.equal(progresso(s, s.itens[1]).pct, 100); // passou da meta: limita em 100%
  // Total: supino 2/4 + crucifixo min(4,3)=3/3 + tríceps 0/3 => 5/10 = 50%
  assert.equal(progressoTotal(s), 50);
  const r = remover(s, cru);
  // Sem o crucifixo na lista: supino 2 de 4 + tríceps 0 de 3 => 2/7 = 29%
  assert.equal(progressoTotal(r.sessao), 29);
});

caso("vizinho anda só pela lista ativa", () => {
  let s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  const [sup, cru, tri] = s.itens.map((i) => i.id);
  s = remover(s, cru).sessao; // sem séries: sai de vez
  assert.equal(vizinho(s, sup, 1), tri);
  assert.equal(vizinho(s, tri, -1), sup);
  assert.equal(vizinho(s, tri, 1), null);
});

caso("aviso do fim do descanso sai uma vez só, mesmo com várias leituras", () => {
  const fim = 5000;
  assert.equal(deveAvisarFimDescanso({ restEndsAt: fim, agora: 4999, marcadoPara: null }), false);
  assert.equal(deveAvisarFimDescanso({ restEndsAt: fim, agora: 5000, marcadoPara: null }), true);
  // Já marcado para esse mesmo descanso: não dispara de novo.
  assert.equal(deveAvisarFimDescanso({ restEndsAt: fim, agora: 5250, marcadoPara: fim }), false);
  // Descanso novo (outro horário final): dispara de novo.
  assert.equal(deveAvisarFimDescanso({ restEndsAt: 9000, agora: 9000, marcadoPara: fim }), true);
  assert.equal(deveAvisarFimDescanso({ restEndsAt: null, agora: 9000, marcadoPara: null }), false);
});

caso("validação recusa dados quebrados (tela desconhecida, sem itens)", () => {
  const s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  assert.equal(sessaoValida({ ...s, tela: "outra" }), false);
  assert.equal(sessaoValida({ ...s, itens: null }), false);
  assert.equal(sessaoValida(null), false);
});

caso("o exercício tirado e colocado de novo vira um registro só no resumo", () => {
  let s = sessaoDeFicha(ficha(), 1000, geradorSequencial());
  const sup = s.itens[0].id;
  s = { ...s, feitas: { [sup]: [serie(8, 40)] } };
  s = remover(s, sup).sessao; // com série: sai da lista, série fica guardada
  s = adicionar(s, ["Supino"], geradorSequencial()); // volta para a lista como item novo
  const novo = s.itens[s.itens.length - 1];
  assert.equal(novo.nome, "Supino");
  assert.notEqual(novo.id, sup);
  s = { ...s, feitas: { ...s.feitas, [novo.id]: [serie(6, 45)] } };
  const resumo = resumoFinal(s);
  assert.deepEqual(resumo, [{ nome: "Supino", sets: [serie(8, 40), serie(6, 45)] }]);
});

caso("progressão da ficha (faixa de reps e tipo) continua valendo na sessão", () => {
  const tpl = { id: "p", exercises: ["Remada"], configs: { Remada: { targetSets: 3, targetReps: 12, restSeconds: 60, repMin: 8, progression: "linear", increment: 5 } } };
  const s = sessaoDeFicha(tpl, 1000, geradorSequencial());
  assert.equal(s.itens[0].config.repMin, 8);
  assert.equal(s.itens[0].config.progression, "linear");
  assert.equal(s.itens[0].config.increment, 5);
  const f = paraFicha(s);
  assert.equal(f.configs.Remada.repMin, 8);
});

caso("campos ao abrir: sem série usa a meta; com séries usa a última; carga 0 deixa vazio", () => {
  // Sem série: meta (como antes)
  assert.deepEqual(camposIniciais([], { load: 40, reps: 10 }), { carga: "40", reps: "10" });
  // Com séries: última série, não a meta
  assert.deepEqual(camposIniciais([serie(8, 40), serie(6, 45)], { load: 40, reps: 10 }), { carga: "45", reps: "6" });
  // Última série com carga 0 (peso corporal): campo de carga vazio, reps da última
  assert.deepEqual(camposIniciais([serie(12, 0)], { load: 20, reps: 10 }), { carga: "", reps: "12" });
  // Meta com carga 0 e sem série: vazio
  assert.deepEqual(camposIniciais([], { load: 0, reps: 12 }), { carga: "", reps: "12" });
});

for (const [nome, fn] of casos) {
  try {
    fn();
    console.log(`OK   ${nome}`);
  } catch (erro) {
    falhas++;
    console.log(`FALHA ${nome}\n     ${erro.message.split("\n").slice(0, 4).join("\n     ")}`);
  }
}
console.log(falhas === 0 ? `\nTodos os ${casos.length} testes passaram.` : `\n${falhas} de ${casos.length} falharam.`);
process.exit(falhas === 0 ? 0 : 1);
