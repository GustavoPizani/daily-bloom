import { createFileRoute } from "@tanstack/react-router";
import { LogOut, Pause, Play, Trash2, Plus, RotateCcw, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AppShell, Card, Section } from "@/components/AppShell";
import { useStore, dadosParaCopia, type ResultadoNuvem } from "@/lib/store";
import { montarCopia, nomeArquivoCopia, validarCopia } from "@/lib/copiaReset";
import { AppleHealthSetup } from "@/components/AppleHealthSetup";
import { ativarAvisos, avisoDeTeste, cadastradoNesteAparelho, estadoAvisos, type EstadoAvisos } from "@/lib/push";
import { iniciarAvisoDescanso } from "@/lib/avisoDescanso";
import { supabase } from "@/lib/supabaseClient";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Ajustes — Reset" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const user = useStore((s) => s.user);
  const logout = useStore((s) => s.logout);
  const targets = useStore((s) => s.targets);
  const updateTargets = useStore((s) => s.updateTargets);

  const todos = useStore((s) => s.todos);
  const habits = useStore((s) => s.habits);
  const morning = useStore((s) => s.morningChecklist);
  const rules = useStore((s) => s.foodRules);

  return (
    <AppShell title="Ajustes">
      <Section title="Conta">
        <Card className="flex items-center justify-between">
          <div>
            <p className="text-sm">{user?.email ?? "—"}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Sessão local</p>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs"
          >
            <LogOut className="h-3.5 w-3.5" /> Sair
          </button>
        </Card>
        <ZerarCard />
        <RestaurarCard />
      </Section>

      <Section title="Avisos">
        <AvisosCard />
      </Section>

      <Section title="Relógio e Apple Saúde">
        <AppleHealthSetup />
      </Section>

      <Section title="Parâmetros do desafio">
        <Card className="space-y-4">
          <NumberField label="% da renda para guardar" value={targets.incomeSavePct} onChange={(v) => updateTargets({ incomeSavePct: v })} />
          <TimeField label="Dormir até" value={targets.sleepBy} onChange={(v) => updateTargets({ sleepBy: v })} />
          <TimeField label="Acordar antes de" value={targets.wakeBy} onChange={(v) => updateTargets({ wakeBy: v })} />
          <NumberField label="Meta de água (L)" value={targets.waterLiters} step={0.5} onChange={(v) => updateTargets({ waterLiters: v })} />
          <NumberField label="Fast food: 1x a cada N dias" value={targets.fastFoodEveryNDays} onChange={(v) => updateTargets({ fastFoodEveryNDays: v })} />
          <NumberField label="Treinos por semana" value={targets.trainPerWeek} onChange={(v) => updateTargets({ trainPerWeek: v })} />
        </Card>
      </Section>

      <Section title="To-dos fixos">
        <EditableList
          items={todos.map((t) => ({ id: t.id, label: t.title, paused: t.paused }))}
          onPause={(id) => useStore.getState().updateTodo(id, { paused: !todos.find((t) => t.id === id)?.paused })}
          onRemove={(id) => useStore.getState().removeTodo(id)}
          onAdd={(label) => useStore.getState().addTodo({ title: label })}
          onRename={(id, label) => useStore.getState().updateTodo(id, { title: label })}
        />
      </Section>

      <Section title="Hábitos">
        <EditableList
          items={habits.map((h) => ({ id: h.id, label: h.title, paused: h.paused }))}
          onPause={(id) => useStore.getState().updateHabit(id, { paused: !habits.find((h) => h.id === id)?.paused })}
          onRemove={(id) => useStore.getState().removeHabit(id)}
          onAdd={(label) => useStore.getState().addHabit(label)}
          onRename={(id, label) => useStore.getState().updateHabit(id, { title: label })}
        />
      </Section>

      <Section title="Checklist matinal">
        <EditableList
          items={morning.map((m) => ({ id: m.id, label: m.title, paused: m.paused }))}
          onPause={(id) => useStore.getState().updateMorningItem(id, { paused: !morning.find((m) => m.id === id)?.paused })}
          onRemove={(id) => useStore.getState().removeMorningItem(id)}
          onAdd={(label) => useStore.getState().addMorningItem(label)}
          onRename={(id, label) => useStore.getState().updateMorningItem(id, { title: label })}
        />
      </Section>

      <Section title="Regras de alimentação">
        <EditableList
          items={rules.map((r) => ({ id: r.id, label: r.title, paused: r.paused }))}
          onPause={(id) => useStore.getState().updateFoodRule(id, { paused: !rules.find((r) => r.id === id)?.paused })}
          onRemove={(id) => useStore.getState().removeFoodRule(id)}
          onAdd={(label) => useStore.getState().addFoodRule(label)}
          onRename={(id, label) => useStore.getState().updateFoodRule(id, { title: label })}
        />
      </Section>
    </AppShell>
  );
}

// Caixa de confirmação própria (o app não usa confirm()).
function Dialogo({
  titulo,
  texto,
  botoes,
  onFechar,
}: {
  titulo: string;
  texto: string;
  botoes: { rotulo: string; onClick: () => void; perigo?: boolean; desabilitado?: boolean }[];
  onFechar?: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-5 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-background p-5">
        <h3 className="font-display text-lg font-bold">{titulo}</h3>
        <p className="text-sm text-muted-foreground">{texto}</p>
        <div className="flex flex-col gap-2">
          {botoes.map((b) => (
            <button
              key={b.rotulo}
              onClick={b.onClick}
              disabled={b.desabilitado}
              className={`min-h-11 rounded-xl border py-2 text-sm font-medium disabled:opacity-40 ${
                b.perigo ? "border-destructive/60 text-destructive" : "border-border"
              }`}
            >
              {b.rotulo}
            </button>
          ))}
          {onFechar && (
            <button onClick={onFechar} className="min-h-11 py-2 text-sm text-muted-foreground">
              Cancelar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function baixarArquivo(arquivo: File) {
  const url = URL.createObjectURL(arquivo);
  const a = document.createElement("a");
  a.href = url;
  a.download = arquivo.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

type EtapaZerar = "guardar" | "guardou" | "pronto" | "zerando";

function ZerarCard() {
  const zerarAgora = useStore((s) => s.zerarAgora);
  const [etapa, setEtapa] = useState<EtapaZerar | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const fechar = () => {
    if (etapa === "zerando") return;
    setEtapa(null);
    setMensagem(null);
  };

  // Gera o arquivo e abre salvar/compartilhar. Não vai para servidor, repositório nem log.
  const guardarCopia = async () => {
    const texto = JSON.stringify(montarCopia(dadosParaCopia()), null, 2);
    const arquivo = new File([texto], nomeArquivoCopia(), { type: "application/json" });
    try {
      if (navigator.canShare?.({ files: [arquivo] })) {
        await navigator.share({ files: [arquivo], title: "Cópia do Reset" });
      } else {
        baixarArquivo(arquivo);
      }
      setMensagem(null);
      setEtapa("guardou");
    } catch (erro) {
      if (erro instanceof DOMException && erro.name === "AbortError") {
        setMensagem("Cópia não guardada. Toque em Guardar cópia de novo.");
        return;
      }
      // Compartilhar falhou de outro jeito: tenta baixar o arquivo.
      try {
        baixarArquivo(arquivo);
        setMensagem(null);
        setEtapa("guardou");
      } catch {
        setMensagem("Não foi possível gerar a cópia. Nada foi zerado.");
      }
    }
  };

  const zerar = async () => {
    setEtapa("zerando");
    setMensagem(null);
    const r: ResultadoNuvem = await zerarAgora();
    if (r.ok) {
      setEtapa(null);
      setMensagem("Zerado. Os dados já estão na nuvem.");
    } else {
      setEtapa("pronto");
      setMensagem(r.mensagem);
    }
  };

  return (
    <>
      <Card className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm">Recomeçar do zero</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Zera histórico, XP, nível, rotina, missões e metas. Mantém fichas de treino, perfil, medidas, remédios e meta de calorias.
          </p>
          {mensagem && <p className="mt-1 text-xs text-muted-foreground">{mensagem}</p>}
        </div>
        <button
          onClick={() => {
            setMensagem(null);
            setEtapa("guardar");
          }}
          className="flex shrink-0 items-center gap-1.5 rounded-md border border-destructive/60 px-3 py-1.5 text-xs text-destructive"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Zerar
        </button>
      </Card>

      {etapa === "guardar" && (
        <Dialogo
          titulo="Guarde uma cópia antes"
          texto={
            mensagem ??
            "Vamos gerar um arquivo com todos os seus dados. Guarde-o em um lugar seguro (por exemplo, Arquivos ou Drive). Só depois de confirmar que guardou o zerar é liberado."
          }
          botoes={[{ rotulo: "Guardar cópia", onClick: guardarCopia }]}
          onFechar={fechar}
        />
      )}
      {etapa === "guardou" && (
        <Dialogo
          titulo="Confirme que guardou"
          texto="Confira se o arquivo foi salvo. Sem ele, não dá para voltar atrás."
          botoes={[
            { rotulo: "Já guardei", onClick: () => setEtapa("pronto") },
            { rotulo: "Guardar cópia de novo", onClick: guardarCopia },
          ]}
          onFechar={fechar}
        />
      )}
      {(etapa === "pronto" || etapa === "zerando") && (
        <Dialogo
          titulo="Zerar agora?"
          texto={
            etapa === "zerando"
              ? "Gravando na nuvem..."
              : mensagem ?? "Isso apaga o histórico, XP, rotina e metas. Não dá para desfazer sem a cópia."
          }
          botoes={[{ rotulo: "Zerar agora", onClick: zerar, perigo: true, desabilitado: etapa === "zerando" }]}
          onFechar={etapa === "zerando" ? undefined : fechar}
        />
      )}
    </>
  );
}

function RestaurarCard() {
  const restaurarCopia = useStore((s) => s.restaurarCopia);
  const entrada = useRef<HTMLInputElement>(null);
  const [pendente, setPendente] = useState<{ dados: Record<string, unknown>; geradoEm: string } | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const escolheu = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    // Arquivo errado é recusado aqui, sem mexer em nada.
    const r = validarCopia(await arquivo.text());
    if (!r.ok) {
      setPendente(null);
      setMensagem(r.erro);
      return;
    }
    setMensagem(null);
    setPendente({ dados: r.dados, geradoEm: r.geradoEm });
  };

  const restaurar = async () => {
    if (!pendente) return;
    setOcupado(true);
    try {
      const r = await restaurarCopia(pendente.dados);
      setMensagem(r.ok ? "Cópia restaurada." : r.mensagem);
    } finally {
      setPendente(null);
      setOcupado(false);
    }
  };

  return (
    <>
      <Card className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm">Restaurar cópia</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Troca os dados atuais pelos de um arquivo de cópia do Reset.
          </p>
          {mensagem && <p className="mt-1 text-xs text-muted-foreground">{mensagem}</p>}
        </div>
        <button
          onClick={() => entrada.current?.click()}
          disabled={ocupado}
          className="flex shrink-0 items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs disabled:opacity-40"
        >
          <Upload className="h-3.5 w-3.5" /> Restaurar
        </button>
        <input
          ref={entrada}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const arquivo = e.target.files?.[0];
            e.target.value = "";
            void escolheu(arquivo);
          }}
        />
      </Card>

      {pendente && (
        <Dialogo
          titulo="Restaurar esta cópia?"
          texto={`Cópia de ${new Date(pendente.geradoEm).toLocaleString("pt-BR")}. Os dados que estão no app agora serão substituídos.`}
          botoes={[{ rotulo: "Restaurar", onClick: restaurar, perigo: true, desabilitado: ocupado }]}
          onFechar={ocupado ? undefined : () => setPendente(null)}
        />
      )}
    </>
  );
}

function AvisosCard() {
  const [estado, setEstado] = useState<EstadoAvisos>(() => estadoAvisos());
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  // null = ainda conferindo no servidor
  const [cadastrado, setCadastrado] = useState<boolean | null>(null);

  const textoEstado: Record<EstadoAvisos, string> = {
    unsupported: "Este navegador não suporta avisos",
    default: "Permissão ainda não pedida",
    granted: "Permitidos neste aparelho",
    denied: "Bloqueados no navegador",
  };

  const conferirCadastro = async () => {
    setCadastrado(await cadastradoNesteAparelho());
  };

  useEffect(() => {
    void conferirCadastro();
  }, []);

  // Os botões sempre voltam ao normal, mesmo se algo der erro.
  const ativar = async () => {
    setOcupado(true);
    try {
      const r = await ativarAvisos();
      setMensagem(r.mensagem);
    } catch (erro) {
      setMensagem(`Não foi possível ativar os avisos: ${erro instanceof Error ? erro.message : String(erro)}.`);
    } finally {
      setEstado(estadoAvisos());
      await conferirCadastro().catch(() => setCadastrado(false));
      setOcupado(false);
    }
  };

  const testarLocal = async () => {
    setOcupado(true);
    try {
      const ok = await avisoDeTeste();
      setMensagem(ok ? "Aviso de teste enviado para o aparelho." : "Ative os avisos antes de testar.");
    } catch (erro) {
      setMensagem(`Teste local falhou: ${erro instanceof Error ? erro.message : String(erro)}.`);
    } finally {
      setOcupado(false);
    }
  };

  // Pede à função um aviso em 15 s. O app não precisa ficar aberto.
  const testarBloqueado = async () => {
    setOcupado(true);
    try {
      const ok = await iniciarAvisoDescanso(supabase, 15);
      setMensagem(
        ok
          ? "Bloqueie a tela agora. O aviso chega em 15 segundos."
          : "Não foi possível agendar o aviso. Confira se você está logado e tente de novo.",
      );
    } catch (erro) {
      setMensagem(`Teste com tela bloqueada falhou: ${erro instanceof Error ? erro.message : String(erro)}.`);
    } finally {
      setOcupado(false);
    }
  };

  const textoCadastro = cadastrado === null ? "Conferindo no servidor..." : cadastrado ? "Cadastrado neste aparelho" : "Não cadastrado";

  return (
    <Card className="space-y-3">
      <p className="text-sm">{textoEstado[estado]}</p>
      <p className="text-sm">{textoCadastro}</p>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={ativar}
          disabled={ocupado || estado === "unsupported" || estado === "denied"}
          className="flex-1 rounded-xl border border-border py-2 text-sm font-medium disabled:opacity-40"
        >
          Ativar avisos
        </button>
        <button
          onClick={testarLocal}
          disabled={ocupado || estado !== "granted"}
          className="flex-1 rounded-xl border border-border py-2 text-sm font-medium disabled:opacity-40"
        >
          Teste local
        </button>
        <button
          onClick={testarBloqueado}
          disabled={ocupado || estado !== "granted" || cadastrado !== true}
          className="w-full rounded-xl border border-border py-2 text-sm font-medium disabled:opacity-40"
        >
          Testar com o celular bloqueado
        </button>
      </div>
      {mensagem && <p className="text-xs text-muted-foreground">{mensagem}</p>}
    </Card>
  );
}

function NumberField({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (v: number) => void; step?: number }) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="text-sm">{label}</span>
      <input
        type="number"
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-24 border-b border-border bg-transparent py-1 text-right text-sm outline-none focus:border-accent"
      />
    </label>
  );
}

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="text-sm">{label}</span>
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-28 border-b border-border bg-transparent py-1 text-right text-sm outline-none focus:border-accent"
      />
    </label>
  );
}

type Item = { id: string; label: string; paused: boolean };
function EditableList({
  items,
  onPause,
  onRemove,
  onAdd,
  onRename,
}: {
  items: Item[];
  onPause: (id: string) => void;
  onRemove: (id: string) => void;
  onAdd: (label: string) => void;
  onRename: (id: string, label: string) => void;
}) {
  const [draft, setDraft] = useState("");
  return (
    <>
      {items.map((it) => (
        <Card key={it.id} className="flex items-center gap-2">
          <input
            value={it.label}
            onChange={(e) => onRename(it.id, e.target.value)}
            className={`flex-1 bg-transparent text-sm outline-none ${it.paused ? "text-muted-foreground line-through" : ""}`}
          />
          <button onClick={() => onPause(it.id)} className="text-muted-foreground hover:text-foreground" aria-label="Pausar">
            {it.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          <button onClick={() => onRemove(it.id)} className="text-muted-foreground hover:text-destructive" aria-label="Remover">
            <Trash2 className="h-4 w-4" />
          </button>
        </Card>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          onAdd(draft.trim());
          setDraft("");
        }}
        className="flex items-center gap-2 rounded-xl border border-dashed border-border/70 px-4 py-3"
      >
        <Plus className="h-4 w-4 text-muted-foreground" />
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Adicionar"
          className="flex-1 bg-transparent text-sm outline-none"
        />
      </form>
    </>
  );
}