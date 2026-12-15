// Teste da lógica do aviso de descanso com relógio simulado (sem esperar de verdade).
// Rodar: node supabase/functions/aviso-descanso/teste-logica.mjs
import { esperarEEnviar, validarSegundos, TETO_ESPERA_MS } from "./logica.ts";
import { generateKeyPairSync } from "node:crypto";

let falhas = 0;
function confere(nome, condicao, detalhe = "") {
  console.log(`${condicao ? "OK  " : "FALHA"} ${nome}${detalhe ? " — " + detalhe : ""}`);
  if (!condicao) falhas++;
}

// Mundo simulado: tempo, linha da tabela, assinaturas, envios e encadeamentos.
function mundo({ inicio = 0, linha, assinaturas = [], mudancas = [] }) {
  const estado = {
    t: inicio,
    linha: { ...linha },
    assinaturas,
    envios: [],
    removidas: [],
    marcados: [],
    encadeamentos: 0,
    mudancas, // [{ em: ms, aplicar: (linha) => void }]
  };
  const aplicarMudancas = () => {
    for (const m of estado.mudancas) {
      if (!m.feita && estado.t >= m.em) {
        m.aplicar(estado.linha);
        m.feita = true;
      }
    }
  };
  const d = {
    agora: () => estado.t,
    async dormir(ms) {
      estado.t += ms;
      aplicarMudancas();
    },
    async lerAviso() {
      aplicarMudancas();
      return { ...estado.linha };
    },
    async listarAssinaturas() {
      return estado.assinaturas;
    },
    async enviarPush(a) {
      estado.envios.push({ endpoint: a.endpoint, t: estado.t });
      return a.endpoint.includes("morta") ? "expirada" : "ok";
    },
    async removerAssinatura(endpoint) {
      estado.removidas.push(endpoint);
    },
    async marcarEnviado(userId, ciclo, quando) {
      estado.marcados.push({ ciclo, quando });
    },
    async encadear(aviso) {
      estado.encadeamentos++;
      // Simula a chamada HTTP encadeada: outra invocação com o mesmo aviso.
      const r = await esperarEEnviar(d, aviso);
      estado.resultadoEncadeado = r;
    },
  };
  return { d, estado };
}

const assinaturaViva = { endpoint: "https://push.exemplo/viva", keys: { p256dh: "x", auth: "y" } };
const assinaturaMorta = { endpoint: "https://push.exemplo/morta", keys: { p256dh: "x", auth: "y" } };
const payload = { title: "Reset: descanso acabou", body: "Hora da próxima série.", url: "/workout", tag: "descanso" };
const aviso = (enviarEm, ciclo = "ciclo-1") => ({ userId: "u1", ciclo, enviarEm, payload });

// 1. Descanso curto (30 s): envia uma vez no horário.
{
  const m = mundo({ linha: { ciclo: "ciclo-1", cancelado: false, enviado_em: null }, assinaturas: [assinaturaViva] });
  const r = await esperarEEnviar(m.d, aviso(30_000));
  confere("descanso de 30 s envia no horário", r === "enviado" && m.estado.envios.length === 1 && m.estado.envios[0].t === 30_000, `t=${m.estado.envios[0]?.t}`);
  confere("descanso curto não encadeia", m.estado.encadeamentos === 0);
}

// 2. Descanso de 180 s: a 1ª chamada espera 120 s, encadeia, a 2ª envia em 180 s.
{
  const m = mundo({ linha: { ciclo: "ciclo-1", cancelado: false, enviado_em: null }, assinaturas: [assinaturaViva] });
  const r = await esperarEEnviar(m.d, aviso(180_000));
  confere("descanso de 180 s encadeia uma vez", m.estado.encadeamentos === 1, `encadeamentos=${m.estado.encadeamentos}`);
  confere("envio único, no horário final (180 s)", m.estado.envios.length === 1 && m.estado.envios[0].t === 180_000, `envios=${JSON.stringify(m.estado.envios)}`);
  confere("primeira chamada espera só o teto", r === "encadeado");
  confere("marca enviado_em do ciclo certo", m.estado.marcados.length === 1 && m.estado.marcados[0].ciclo === "ciclo-1");
}

// 3. Cancelado durante a espera longa: não envia nem encadeia.
{
  const m = mundo({
    linha: { ciclo: "ciclo-1", cancelado: false, enviado_em: null },
    assinaturas: [assinaturaViva],
    mudancas: [{ em: 50_000, aplicar: (l) => (l.cancelado = true) }],
  });
  const r = await esperarEEnviar(m.d, aviso(180_000));
  confere("cancelado com app aberto não envia", r === "parado" && m.estado.envios.length === 0);
  confere("cancelado não encadeia", m.estado.encadeamentos === 0);
}

// 4. Novo descanso começou (outro ciclo) antes do fim: o antigo não envia.
{
  const m = mundo({
    linha: { ciclo: "ciclo-1", cancelado: false, enviado_em: null },
    assinaturas: [assinaturaViva],
    mudancas: [{ em: 40_000, aplicar: (l) => (l.ciclo = "ciclo-2") }],
  });
  const r = await esperarEEnviar(m.d, aviso(180_000));
  confere("ciclo antigo não envia nem encadeia quando há descanso novo", r === "parado" && m.estado.envios.length === 0 && m.estado.encadeamentos === 0);
}

// 5. Assinatura expirada (410) é removida e o envio segue para as outras.
{
  const m = mundo({
    linha: { ciclo: "ciclo-1", cancelado: false, enviado_em: null },
    assinaturas: [assinaturaMorta, assinaturaViva],
  });
  await esperarEEnviar(m.d, aviso(10_000));
  confere("assinatura expirada é removida", m.estado.removidas.length === 1 && m.estado.removidas[0].includes("morta"));
  confere("envio segue para a assinatura viva", m.estado.envios.length === 2);
}

// 6. Entrada inválida: segundos fora de 1..600, decimal ou texto são recusados.
{
  const casos = [[0, false], [1, true], [600, true], [601, false], [12.5, false], ["60", false], [null, false]];
  const ok = casos.every(([v, esperado]) => (validarSegundos(v) !== null) === esperado);
  confere("validação de segundos (1..600, inteiro)", ok);
}

// 7. Chave VAPID de teste gerada na hora: formato compatível com o cliente (65 bytes públicos).
{
  const { publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const jwk = publicKey.export({ format: "jwk" });
  const bytes = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]);
  const pub = bytes.toString("base64url");
  confere("chave pública de teste tem 65 bytes (87 caracteres base64url)", bytes.length === 65 && pub.length === 87, `tamanho=${pub.length}`);
  confere("teto de espera é 120 s", TETO_ESPERA_MS === 120_000);
}

console.log(falhas === 0 ? "\nTodos os testes passaram." : `\n${falhas} teste(s) falharam.`);
process.exit(falhas === 0 ? 0 : 1);
