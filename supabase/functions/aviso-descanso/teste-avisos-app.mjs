// Teste da lógica dos avisos do app: gravação da inscrição, conferência no servidor e fim do descanso.
// Cliente Supabase simulado (sem rede, sem banco real). Não lê .env nem chaves.
// Rodar: node supabase/functions/aviso-descanso/teste-avisos-app.mjs
import {
  gravarInscricao,
  inscricaoExisteNoServidor,
  aoFimDoDescanso,
  LIMITE_ATRASO_AVISO_MS,
} from "../../../src/lib/pushLogica.ts";

let falhas = 0;
function confere(nome, condicao, detalhe = "") {
  console.log(`${condicao ? "OK  " : "FALHA"} ${nome}${detalhe ? " — " + detalhe : ""}`);
  if (!condicao) falhas++;
}

// Tabela push_subscriptions simulada: endpoint é único (como no banco) e DELETE só atinge linhas filtradas.
function clienteFalso({ falhasInsert = 0, erroSelect = false } = {}) {
  const linhas = [];
  const contagem = { insert: 0, delete: 0, select: 0 };
  let falhasRestantes = falhasInsert;
  return {
    linhas,
    contagem,
    from(tabela) {
      const filtros = {};
      let operacao = null;
      let dados = null;
      const b = {
        select() {
          operacao = "select";
          return b;
        },
        delete() {
          operacao = "delete";
          return b;
        },
        insert(linha) {
          operacao = "insert";
          dados = linha;
          return b;
        },
        eq(coluna, valor) {
          filtros[coluna] = valor;
          return b;
        },
        limit() {
          return b;
        },
        then(ok, falha) {
          return Promise.resolve(executa()).then(ok, falha);
        },
      };
      function casa(linha) {
        return Object.entries(filtros).every(([c, v]) => linha[c] === v);
      }
      function executa() {
        if (tabela !== "push_subscriptions") return { data: null, error: { message: "tabela inesperada" } };
        if (operacao === "delete") {
          contagem.delete++;
          for (let i = linhas.length - 1; i >= 0; i--) if (casa(linhas[i])) linhas.splice(i, 1);
          return { data: null, error: null };
        }
        if (operacao === "insert") {
          contagem.insert++;
          if (falhasRestantes > 0) {
            falhasRestantes--;
            return { data: null, error: { message: "falha simulada" } };
          }
          if (linhas.some((l) => l.endpoint === dados.endpoint)) {
            return { data: null, error: { message: "endpoint já existe (unique)" } };
          }
          linhas.push({ ...dados });
          return { data: null, error: null };
        }
        if (operacao === "select") {
          contagem.select++;
          if (erroSelect) return { data: null, error: { message: "sem acesso" } };
          return { data: linhas.filter(casa), error: null };
        }
        return { data: null, error: { message: "operação inesperada" } };
      }
      return b;
    },
  };
}

const linhaBase = { user_id: "u1", endpoint: "https://push.exemplo/aparelho-1", p256dh: "k1", auth: "a1" };

// 1) Inscrição repetida salva sem duplicar
{
  const sb = clienteFalso();
  const ok1 = await gravarInscricao(sb, linhaBase);
  const ok2 = await gravarInscricao(sb, linhaBase);
  confere("inscrição repetida: as duas gravações dão certo", ok1 && ok2);
  confere("inscrição repetida: continua 1 linha para o aparelho", sb.linhas.length === 1, `linhas=${sb.linhas.length}`);
  confere("inscrição repetida: a segunda gravação não apaga nem insere (linha igual)", sb.contagem.delete === 1 && sb.contagem.insert === 1, `delete=${sb.contagem.delete} insert=${sb.contagem.insert}`);
}

// 1b) Linha igual não apaga nem insere
{
  const sb = clienteFalso();
  await gravarInscricao(sb, linhaBase);
  const antes = { ...sb.contagem };
  const ok = await gravarInscricao(sb, linhaBase);
  confere(
    "linha igual: devolve true sem apagar nem inserir",
    ok === true && sb.contagem.delete === antes.delete && sb.contagem.insert === antes.insert,
  );
}

// 1c) Chave diferente troca a linha
{
  const sb = clienteFalso();
  await gravarInscricao(sb, linhaBase);
  const ok = await gravarInscricao(sb, { ...linhaBase, p256dh: "k2-nova", auth: "a2-nova" });
  confere(
    "chave diferente: troca a linha e mantém 1 registro",
    ok === true && sb.linhas.length === 1 && sb.linhas[0].p256dh === "k2-nova" && sb.linhas[0].auth === "a2-nova",
  );
}

// 1d) Leitura com erro não apaga nada
{
  const sb = clienteFalso({ erroSelect: true });
  sb.linhas.push({ ...linhaBase });
  const antes = { ...sb.contagem };
  const ok = await gravarInscricao(sb, { ...linhaBase, p256dh: "k3", auth: "a3" });
  confere(
    "leitura com erro: devolve false e não apaga nem insere",
    ok === false && sb.contagem.delete === antes.delete && sb.contagem.insert === antes.insert && sb.linhas.length === 1,
  );
}

// 2) Inserção falha uma vez: tenta de novo e salva
{
  const sb = clienteFalso({ falhasInsert: 1 });
  const ok = await gravarInscricao(sb, linhaBase);
  confere("inserção que falha uma vez é repetida e salva", ok && sb.linhas.length === 1, `insert=${sb.contagem.insert}`);
}

// 3) Inserção falha duas vezes: devolve falso (quem chama mostra a mensagem)
{
  const sb = clienteFalso({ falhasInsert: 2 });
  const ok = await gravarInscricao(sb, linhaBase);
  confere("inserção que falha duas vezes devolve falso", ok === false && sb.linhas.length === 0);
}

// 4) Conferência no servidor
{
  const sb = clienteFalso();
  const antes = await inscricaoExisteNoServidor(sb, "u1", linhaBase.endpoint);
  await gravarInscricao(sb, linhaBase);
  const depois = await inscricaoExisteNoServidor(sb, "u1", linhaBase.endpoint);
  const outraPessoa = await inscricaoExisteNoServidor(sb, "u2", linhaBase.endpoint);
  confere("conferência: sem linha → não cadastrado", antes === false);
  confere("conferência: com linha → cadastrado", depois === true);
  confere("conferência: outra pessoa não conta", outraPessoa === false);
  const sbErro = clienteFalso({ erroSelect: true });
  confere("conferência: erro de acesso → não cadastrado (sem lançar erro)", (await inscricaoExisteNoServidor(sbErro, "u1", linhaBase.endpoint)) === false);
}

// Ações de fim de descanso com contadores
function acoes({ localOk = true, localLanca = false } = {}) {
  const c = { local: 0, cancela: 0 };
  return {
    c,
    mostrarLocal: async () => {
      c.local++;
      if (localLanca) throw new Error("sem service worker");
      return localOk;
    },
    cancelarPush: async () => {
      c.cancela++;
      return true;
    },
  };
}

// 5) Descanso acabou com o app visível: 1 aviso local e depois cancela o push
{
  const a = acoes();
  const r = await aoFimDoDescanso({ visivel: true, atrasoMs: 0 }, a);
  confere("app visível: sai 1 aviso local", a.c.local === 1, `local=${a.c.local}`);
  confere("app visível: cancela o push depois da local", a.c.cancela === 1 && r === "local-e-cancelado");
}

// 6) App em segundo plano: não mostra local e não cancela (o push segue)
{
  const a = acoes();
  const r = await aoFimDoDescanso({ visivel: false, atrasoMs: 0 }, a);
  confere("segundo plano: não mostra local", a.c.local === 0 && r === "sem-local");
  confere("segundo plano: não cancela o push", a.c.cancela === 0);
}

// 7) Volta atrasada (mais de 3 s): não duplica, não mostra local
{
  const a = acoes();
  const r = await aoFimDoDescanso({ visivel: true, atrasoMs: LIMITE_ATRASO_AVISO_MS + 1 }, a);
  confere("volta atrasada: não mostra local (push já saiu)", a.c.local === 0 && r === "sem-local");
  confere("volta atrasada: não cancela push", a.c.cancela === 0);
}

// 8) Atraso exatamente no limite ainda conta como visível
{
  const a = acoes();
  await aoFimDoDescanso({ visivel: true, atrasoMs: LIMITE_ATRASO_AVISO_MS }, a);
  confere("atraso no limite de 3 s: ainda mostra local", a.c.local === 1);
}

// 9) Se a local falhar (devolve falso), o push NÃO é cancelado
{
  const a = acoes({ localOk: false });
  const r = await aoFimDoDescanso({ visivel: true, atrasoMs: 0 }, a);
  confere("local falhou: não cancela o push", a.c.cancela === 0 && r === "local-falhou");
}

// 10) Se a local lançar erro, o push também não é cancelado e nada quebra
{
  const a = acoes({ localLanca: true });
  const r = await aoFimDoDescanso({ visivel: true, atrasoMs: 0 }, a);
  confere("local lança erro: não cancela e não quebra", a.c.cancela === 0 && r === "local-falhou");
}

console.log(falhas === 0 ? "\nTodos os testes passaram." : `\n${falhas} teste(s) falharam.`);
process.exit(falhas === 0 ? 0 : 1);
