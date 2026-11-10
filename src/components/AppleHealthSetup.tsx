import { useEffect, useState } from "react";
import { Copy, Check, Loader2, RotateCw, Watch } from "lucide-react";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabaseClient";
import { SHORTCUT_NAME, getOrCreateHealthToken, rotateHealthToken } from "@/lib/health";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
const RPC_URL = `${SUPABASE_URL}/rest/v1/rpc/import_health`;

function CopyRow({ label, value, secret = false }: { label: string; value: string; secret?: boolean }) {
  const [done, setDone] = useState(false);
  const shown = secret ? value.slice(0, 6) + "…" + value.slice(-4) : value;
  return (
    <div className="flex items-center gap-2 rounded-lg bg-background/50 px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-[9px] uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="truncate font-mono text-[11px]">{shown}</p>
      </div>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setDone(true);
            setTimeout(() => setDone(false), 1500);
          } catch {
            /* clipboard blocked */
          }
        }}
        className="text-muted-foreground hover:text-foreground"
        aria-label={`Copiar ${label}`}
      >
        {done ? <Check className="h-4 w-4 text-xp" /> : <Copy className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function AppleHealthSetup() {
  const user = useStore((s) => s.user);
  const profile = useStore((s) => s.profile);
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [test, setTest] = useState<"idle" | "busy" | "ok" | "fail">("idle");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    getOrCreateHealthToken(user.id)
      .then(setToken)
      .catch((e: Error) =>
        setError(
          /health_tokens|relation|schema cache/i.test(e.message)
            ? "Falta rodar a migration 0002_health_import.sql no Supabase."
            : e.message,
        ),
      );
  }, [user]);

  const runTest = async () => {
    if (!token) return;
    setTest("busy");
    const { error: e1 } = await supabase.rpc("import_health", {
      p_token: token,
      p_session: "teste",
      p_payload: { hr_count: 0, kcal_count: 0, test: true },
    });
    if (e1) {
      setError(e1.message);
      setTest("fail");
      return;
    }
    await supabase.from("health_imports").delete().eq("session_id", "teste");
    setTest("ok");
  };

  return (
    <div className="card-game space-y-3 rounded-xl p-4">
      <div className="flex items-center gap-2">
        <Watch className="h-5 w-5 text-accent" />
        <div className="flex-1">
          <p className="text-sm font-medium">Apple Saúde / smartwatch</p>
          <p className="text-[11px] text-muted-foreground">
            FC e gasto do relógio (QCY, Apple Watch…) no horário exato de cada treino.
          </p>
        </div>
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}
      {!token && !error && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}

      {token && (
        <>
          <div className="space-y-1.5">
            <CopyRow label="Endereço (URL)" value={RPC_URL} />
            <CopyRow label="apikey (cabeçalho)" value={SUPABASE_KEY} />
            <CopyRow label="Seu código pessoal (p_token)" value={token} secret />
          </div>

          <div className="flex gap-2">
            <button
              onClick={runTest}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-xs"
            >
              {test === "busy" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {test === "ok" ? "✅ Conexão ok" : test === "fail" ? "❌ Falhou" : "Testar conexão"}
            </button>
            <button
              onClick={async () => {
                if (!user || !confirm("Gerar um novo código? O atalho antigo para de funcionar.")) return;
                setToken(await rotateHealthToken(user.id));
              }}
              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs text-muted-foreground"
            >
              <RotateCw className="h-3.5 w-3.5" /> Novo código
            </button>
          </div>

          {(!profile.age || !profile.sex) && (
            <p className="text-[11px] text-muted-foreground">
              Preencha idade e sexo no seu perfil (Saúde) para o app calcular o gasto pela frequência cardíaca quando o
              relógio não registrar a energia.
            </p>
          )}

          <button onClick={() => setOpen((v) => !v)} className="text-xs text-accent">
            {open ? "Esconder" : "Ver"} como montar o atalho “{SHORTCUT_NAME}”
          </button>

          {open && (
            <ol className="list-decimal space-y-2 pl-5 text-[12px] leading-relaxed text-muted-foreground">
              <li>
                No iPhone, confira em <b>Ajustes › Saúde › Acesso a Dados</b> que o app do QCY grava{" "}
                <b>Frequência Cardíaca</b> e <b>Energia Ativa</b>.
              </li>
              <li>
                Abra <b>Atalhos</b>, toque em <b>+</b> e dê o nome exato <b>{SHORTCUT_NAME}</b>.
              </li>
              <li>
                Adicione <b>Obter Dicionário da Entrada</b> (entrada: <i>Entrada do Atalho</i>).
              </li>
              <li>
                Adicione 3× <b>Obter Valor do Dicionário</b> para as chaves <code>start</code>, <code>end</code> e{" "}
                <code>session</code>. Depois de <code>start</code> e <code>end</code>, use <b>Obter Datas da Entrada</b>{" "}
                e renomeie as variáveis para <i>Início</i>, <i>Fim</i> e <i>Sessão</i>.
              </li>
              <li>
                <b>Encontrar Amostras de Saúde</b> onde <i>Tipo</i> é <b>Frequência Cardíaca</b> e <i>Data de Início</i>{" "}
                está entre <i>Início</i> e <i>Fim</i>. Em seguida <b>Obter Detalhes das Amostras de Saúde › Valor</b>.
              </li>
              <li>
                Use <b>Calcular Estatísticas</b> (Média, Máximo, Mínimo) e <b>Contar</b> sobre esses valores →{" "}
                <code>hr_avg</code>, <code>hr_max</code>, <code>hr_min</code>, <code>hr_count</code>.
              </li>
              <li>
                Repita o passo 5 com <b>Energia Ativa</b> e calcule <b>Soma</b> e <b>Contar</b> →{" "}
                <code>kcal_sum</code>, <code>kcal_count</code>.
              </li>
              <li>
                Adicione <b>Dicionário</b> com as 6 chaves acima (tipo Número).
              </li>
              <li>
                Adicione <b>Obter Conteúdo do URL</b>: URL = <i>Endereço</i> acima, Método <b>POST</b>, Cabeçalhos{" "}
                <code>apikey</code> = <i>apikey</i> acima e <code>Content-Type</code> = <code>application/json</code>,
                Corpo <b>JSON</b> com <code>p_token</code> (texto = seu código), <code>p_session</code> (<i>Sessão</i>) e{" "}
                <code>p_payload</code> (o <i>Dicionário</i>).
              </li>
              <li>
                (Opcional) <b>Mostrar Notificação</b> “Treino enviado ao Reset ✅”. Na primeira vez o iPhone pede
                permissão para ler o Saúde — permita.
              </li>
              <li>
                Pronto: ao finalizar um treino toque em <b>Buscar no Apple Saúde</b>, o atalho roda e você volta ao
                Reset.
              </li>
            </ol>
          )}
        </>
      )}
    </div>
  );
}
