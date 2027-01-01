// Testes: cópia, validação, zerar, gravação com verificação de versão e busca de academia.
// Sem navegador, sem banco real. Rodar: node src/lib/copiaReset.teste.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { montarCopia, nomeArquivoCopia, validarCopia, zerarDados, VERSAO_COPIA } from "./copiaReset.ts";
import { gravarNuvem } from "./sincronizacao.ts";
import { searchCatalog, expandirApelidos } from "./catalog.ts";

let falhas = 0;
const casos = [];
const caso = (nome, fn) => casos.push([nome, fn]);

// Dados de exemplo (formato de cloud data, com valores do usuário)
const vazio = () => ({
  todos: [],
  todoHistory: {},
  habits: [],
  morningChecklist: [],
  foodRules: [],
  meals: [],
  water: {},
  fastFood: [],
  workouts: [],
  workoutTemplates: [],
  trainingSessions: [],
  morning: {},
  weeklyPlan: {},
  income: {},
  targets: { incomeSavePct: 20 },
  weightLog: {},
  medications: [],
  medicationLog: {},
  bioimpedanceHistory: [],
  calorieGoal: 2000,
  profile: {},
  exerciseNameCache: {},
  exerciseMeta: {},
  exerciseGifCache: {},
  hero: { name: "", avatarSeed: "semente" },
  challengeStartDate: null,
  onboarded: false,
});
const cheio = () => ({
  ...vazio(),
  todos: [{ id: "t1", title: "x" }],
  todoHistory: { "2026-12-30": { t1: true } },
  habits: [{ id: "h1" }],
  workouts: [{ id: "w1", exercise: "Supino" }],
  water: { "2026-12-30": 2 },
  income: { "2026-12": { income: 1000, saved: 200 } },
  targets: { incomeSavePct: 30 },
  workoutTemplates: [{ id: "f1", name: "Peito" }],
  profile: { idade: 40 },
  weightLog: { "2026-12-30": 80 },
  bioimpedanceHistory: [{ id: "b1" }],
  medications: [{ id: "m1", nome: "Remédio" }],
  medicationLog: { "2026-12-30": { m1: [true] } },
  calorieGoal: 2300,
  hero: { name: "Gustavo", avatarSeed: "s1", body: { altura: 180 } },
  exerciseMeta: { Supino: { sourceName: "bench" } },
  challengeStartDate: "2026-01-01",
  onboarded: true,
});

caso("arquivo de cópia tem app, tipo, versão, data e dados", () => {
  const c = montarCopia({ a: 1 }, new Date("2027-01-01T20:15:00Z"));
  assert.equal(c.app, "reset");
  assert.equal(c.tipo, "copia");
  assert.equal(c.versao, VERSAO_COPIA);
  assert.equal(c.geradoEm, "2027-01-01T20:15:00.000Z");
  assert.deepEqual(c.dados, { a: 1 });
});

caso("nome do arquivo leva a data e a hora local", () => {
  assert.equal(nomeArquivoCopia(new Date(2027, 0, 1, 21, 5)), "reset-copia-2027-01-01-2105.json");
});

caso("valida e aceita uma cópia correta (ida e volta)", () => {
  const texto = JSON.stringify(montarCopia(cheio(), new Date("2027-01-01T20:00:00Z")));
  const r = validarCopia(texto);
  assert.equal(r.ok, true);
  assert.deepEqual(r.dados, cheio());
  assert.equal(r.geradoEm, "2027-01-01T20:00:00.000Z");
});

caso("recusa arquivo estragado, de outro app, de outro tipo ou sem listas", () => {
  const msg = "Este arquivo não é uma cópia do Reset. Nada foi alterado.";
  const ok = montarCopia(cheio());
  assert.deepEqual(validarCopia("{não é json"), { ok: false, erro: msg });
  assert.deepEqual(validarCopia("[1,2,3]"), { ok: false, erro: msg });
  assert.deepEqual(validarCopia(JSON.stringify({ ...ok, app: "outro" })), { ok: false, erro: msg });
  assert.deepEqual(validarCopia(JSON.stringify({ ...ok, tipo: "lista" })), { ok: false, erro: msg });
  assert.deepEqual(validarCopia(JSON.stringify({ ...ok, geradoEm: "não é data" })), { ok: false, erro: msg });
  assert.deepEqual(validarCopia(JSON.stringify({ ...ok, dados: [] })), { ok: false, erro: msg });
  const semTodos = { ...cheio() };
  delete semTodos.todos;
  assert.deepEqual(validarCopia(JSON.stringify({ ...ok, dados: semTodos })), { ok: false, erro: msg });
  const hero = { ...cheio(), hero: "texto" };
  assert.equal(validarCopia(JSON.stringify({ ...ok, dados: hero })).ok, false);
});

caso("recusa versão que o app não conhece", () => {
  const r = validarCopia(JSON.stringify({ ...montarCopia(cheio()), versao: 99 }));
  assert.equal(r.ok, false);
  assert.match(r.erro, /versão/);
});

caso("zerar: mantém fichas, perfil, medidas, remédios, registro e meta de calorias", () => {
  const z = zerarDados(cheio(), vazio());
  assert.deepEqual(z.workoutTemplates, [{ id: "f1", name: "Peito" }]);
  assert.deepEqual(z.profile, { idade: 40 });
  assert.deepEqual(z.weightLog, { "2026-12-30": 80 });
  assert.deepEqual(z.bioimpedanceHistory, [{ id: "b1" }]);
  assert.deepEqual(z.medications, [{ id: "m1", nome: "Remédio" }]);
  assert.deepEqual(z.medicationLog, { "2026-12-30": { m1: [true] } });
  assert.equal(z.calorieGoal, 2300);
  assert.deepEqual(z.exerciseMeta, { Supino: { sourceName: "bench" } });
  assert.deepEqual(z.hero, { name: "Gustavo", avatarSeed: "s1", body: { altura: 180 } });
});

caso("zerar: apaga histórico, rotina, treinos feitos e metas", () => {
  const z = zerarDados(cheio(), vazio());
  assert.deepEqual(z.todos, []);
  assert.deepEqual(z.todoHistory, {});
  assert.deepEqual(z.habits, []);
  assert.deepEqual(z.workouts, []);
  assert.deepEqual(z.water, {});
  assert.deepEqual(z.income, {});
  assert.deepEqual(z.targets, { incomeSavePct: 20 });
  assert.equal(z.onboarded, false);
  assert.equal(z.challengeStartDate, null);
});

caso("zerar não altera o objeto de entrada", () => {
  const atual = cheio();
  const antes = JSON.stringify(atual);
  zerarDados(atual, vazio());
  assert.equal(JSON.stringify(atual), antes);
});

// Banco falso que guarda uma linha (como a app_state) e conta as escritas.
function bancoFalso({ linhaExiste = false, versao = "v1", falhaRede = false } = {}) {
  const b = { linha: linhaExiste ? { updated_at: versao, data: {} } : null, escritas: 0 };
  return {
    estado: b,
    banco: {
      lerAtualizado: async () => {
        if (falhaRede) throw new Error("Failed to fetch");
        return { atualizadoEm: b.linha?.updated_at ?? null, erro: null };
      },
      inserir: async (_id, dados, agora) => {
        if (falhaRede) throw new Error("Failed to fetch");
        if (b.linha) return { erro: { message: "duplicate key" } };
        b.linha = { updated_at: agora, data: dados };
        b.escritas++;
        return { erro: null };
      },
      atualizarSe: async (_id, dados, agora, esperado) => {
        if (falhaRede) throw new Error("Failed to fetch");
        if (!b.linha || b.linha.updated_at !== esperado) return { linhas: 0, erro: null };
        b.linha = { updated_at: agora, data: dados };
        b.escritas++;
        return { linhas: 1, erro: null };
      },
    },
  };
}

caso("gravação: primeira vez cria a linha e devolve a versão nova", async () => {
  const f = bancoFalso();
  const r = await gravarNuvem(f.banco, "u", { a: 1 }, null, "2027-01-01T10:00:00.000Z");
  assert.deepEqual(r, { status: "ok", atualizadoEm: "2027-01-01T10:00:00.000Z" });
  assert.equal(f.estado.linha.data.a, 1);
});

caso("gravação: com a versão certa, atualiza", async () => {
  const f = bancoFalso({ linhaExiste: true, versao: "v1" });
  const r = await gravarNuvem(f.banco, "u", { a: 2 }, "v1", "v2");
  assert.equal(r.status, "ok");
  assert.equal(f.estado.linha.data.a, 2);
});

caso("dois aparelhos: o que ficou com versão velha não sobrescreve (vira conflito)", async () => {
  const f = bancoFalso({ linhaExiste: true, versao: "v1" });
  // Aparelho A zera e grava (v1 -> v2)
  const a = await gravarNuvem(f.banco, "u", { zerado: true }, "v1", "v2");
  assert.equal(a.status, "ok");
  // Aparelho B, ainda com v1 e dados velhos, tenta gravar
  const b = await gravarNuvem(f.banco, "u", { velho: true }, "v1", "v3");
  assert.deepEqual(b, { status: "conflito" });
  assert.deepEqual(f.estado.linha.data, { zerado: true }, "os dados zerados continuam na nuvem");
});

caso("gravação: primeira vez com linha já existente vira conflito, não sobrescreve", async () => {
  const f = bancoFalso({ linhaExiste: true, versao: "v9" });
  const r = await gravarNuvem(f.banco, "u", { velho: true }, null, "v10");
  assert.deepEqual(r, { status: "conflito" });
  assert.equal(f.estado.escritas, 0);
});

caso("sem internet: vira erro e nada é gravado", async () => {
  const f = bancoFalso({ linhaExiste: true, versao: "v1", falhaRede: true });
  const r = await gravarNuvem(f.banco, "u", { a: 1 }, "v1", "v2");
  assert.equal(r.status, "erro");
  assert.equal(f.estado.escritas, 0);
});

caso("erro do banco ao atualizar vira erro (não conflito)", async () => {
  const banco = {
    lerAtualizado: async () => ({ atualizadoEm: "v1", erro: null }),
    inserir: async () => ({ erro: null }),
    atualizarSe: async () => ({ linhas: 0, erro: { message: "permission denied" } }),
  };
  const r = await gravarNuvem(banco, "u", {}, "v1", "v2");
  assert.deepEqual(r, { status: "erro", mensagem: "permission denied" });
});

// --- Busca com nomes de academia (usa o catálogo real do app) ---
const catalogo = JSON.parse(readFileSync(new URL("../../public/exercises/index.json", import.meta.url), "utf8"));

caso("expandir apelidos: adutora vira adução, puxador vira puxada", () => {
  assert.equal(expandirApelidos("Cadeira Adutora"), "aducao quadril");
  assert.equal(expandirApelidos("puxador"), "puxada");
});

caso("busca 'cadeira adutora' acha 0598 (adução de quadril sentado na máquina)", () => {
  const ids = searchCatalog(catalogo, "cadeira adutora", 60).map((e) => e.id);
  assert.ok(ids.includes("0598"), `faltou 0598; achei ${ids.slice(0, 10).join(",")}`);
});

caso("busca de academia: abdutora, flexora, extensora, mesa flexora, puxador, crucifixo, remada baixa", () => {
  const acha = (q, id) => {
    const ids = searchCatalog(catalogo, q, 200).map((e) => e.id);
    assert.ok(ids.includes(id), `'${q}' deveria achar ${id}`);
  };
  acha("cadeira abdutora", "0597");
  acha("flexora", "0582");
  acha("cadeira extensora", "0585");
  acha("mesa flexora", "0586");
  acha("puxador", "0197");
  acha("crucifixo na máquina", "0596");
  acha("remada baixa", "0180");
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
