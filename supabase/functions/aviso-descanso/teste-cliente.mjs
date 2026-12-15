// Teste da ligação do app com a função, com cliente simulado (sem rede).
// Rodar: node supabase/functions/aviso-descanso/teste-cliente.mjs
import { iniciarAvisoDescanso, cancelarAvisoDescanso } from "../../../src/lib/avisoDescanso.ts";

let falhas = 0;
function confere(nome, condicao, detalhe = "") {
  console.log(`${condicao ? "OK  " : "FALHA"} ${nome}${detalhe ? " — " + detalhe : ""}`);
  if (!condicao) falhas++;
}

function clienteFalso({ invokeErro = null, invokeLanca = false, sessao = { user: { id: "u1" } }, updateErro = null } = {}) {
  const chamadas = { invoke: [], update: null, eq: null };
  return {
    chamadas,
    functions: {
      async invoke(nome, opts) {
        chamadas.invoke.push({ nome, body: opts.body });
        if (invokeLanca) throw new Error("sem rede");
        return { data: null, error: invokeErro };
      },
    },
    auth: { async getSession() { return { data: { session: sessao } }; } },
    from(tabela) {
      chamadas.tabela = tabela;
      return {
        update(valores) {
          chamadas.update = valores;
          return {
            eq(coluna, valor) {
              chamadas.eq = [coluna, valor];
              return Promise.resolve({ error: updateErro });
            },
          };
        },
      };
    },
  };
}

// 1. Função responde OK: envia os segundos e a URL, devolve true.
{
  const sb = clienteFalso();
  const ok = await iniciarAvisoDescanso(sb, 90, "/workout");
  confere("chama a função com os segundos", ok && sb.chamadas.invoke[0]?.nome === "aviso-descanso" && sb.chamadas.invoke[0].body.segundos === 90);
}

// 2. Sem rede (exceção): não lança, devolve false.
{
  const sb = clienteFalso({ invokeLanca: true });
  let lancou = false;
  let ok;
  try { ok = await iniciarAvisoDescanso(sb, 90); } catch { lancou = true; }
  confere("sem rede não lança e não quebra o descanso", !lancou && ok === false);
}

// 3. Função devolve erro (ex.: não publicada, 400): não lança, devolve false.
{
  const sb = clienteFalso({ invokeErro: { status: 404 } });
  let lancou = false;
  let ok;
  try { ok = await iniciarAvisoDescanso(sb, 90); } catch { lancou = true; }
  confere("função não publicada (erro) não lança", !lancou && ok === false);
}

// 4. Cancelar: marca cancelado só na linha do próprio usuário.
{
  const sb = clienteFalso();
  const ok = await cancelarAvisoDescanso(sb);
  confere(
    "cancelar grava cancelado=true na linha do usuário",
    ok && sb.chamadas.tabela === "aviso_descanso" && sb.chamadas.update.cancelado === true && sb.chamadas.eq[0] === "user_id" && sb.chamadas.eq[1] === "u1",
  );
}

// 5. Cancelar sem sessão: não toca no banco.
{
  const sb = clienteFalso({ sessao: null });
  const ok = await cancelarAvisoDescanso(sb);
  confere("sem sessão não cancela nem toca no banco", ok === false && sb.chamadas.update === null);
}

// 6. Cancelar com erro de banco: não lança.
{
  const sb = clienteFalso({ updateErro: { message: "rls" } });
  const ok = await cancelarAvisoDescanso(sb);
  confere("erro ao cancelar não lança", ok === false);
}

console.log(falhas === 0 ? "\nTodos os testes do cliente passaram." : `\n${falhas} teste(s) falharam.`);
process.exit(falhas === 0 ? 0 : 1);
