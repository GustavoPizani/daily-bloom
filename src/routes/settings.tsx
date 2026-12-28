import { createFileRoute } from "@tanstack/react-router";
import { LogOut, Pause, Play, Trash2, Plus, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell, Card, Section } from "@/components/AppShell";
import { useStore } from "@/lib/store";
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
  const resetProgress = useStore((s) => s.resetProgress);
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
        <Card className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm">Recomeçar do zero</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Zera nível, XP, histórico, missões, juramentos, rotina e metas. Mantém fichas de treino, perfil e medidas.
            </p>
          </div>
          <button
            onClick={() => {
              if (
                confirm(
                  "Apagar todo o progresso e recomeçar? Fichas de treino, perfil e medidas ficam. Isso não pode ser desfeito.",
                )
              )
                resetProgress();
            }}
            className="flex shrink-0 items-center gap-1.5 rounded-md border border-destructive/60 px-3 py-1.5 text-xs text-destructive"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Zerar
          </button>
        </Card>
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