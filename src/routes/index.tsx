import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";
import { AppShell, Card, Section } from "@/components/AppShell";
import {
  useStore,
  todayKey,
  monthKey,
  isSunday,
  currentSundayKey,
} from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hoje — Nordic" },
      { name: "description", content: "Dia a dia, metas e hábitos do Desafio de 6 meses." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const date = todayKey();
  const ym = monthKey();
  const sundayKey = currentSundayKey();

  const todos = useStore((s) => s.todos.filter((t) => !t.paused));
  const habits = useStore((s) => s.habits.filter((h) => !h.paused));
  const targets = useStore((s) => s.targets);
  const income = useStore((s) => s.income[ym]);
  const weeklyPlan = useStore((s) => s.weeklyPlan[sundayKey] ?? false);

  const toggleTodo = useStore((s) => s.toggleTodo);
  const addTodo = useStore((s) => s.addTodo);
  const removeTodo = useStore((s) => s.removeTodo);
  const toggleHabit = useStore((s) => s.toggleHabit);
  const setIncome = useStore((s) => s.setIncome);
  const setWeeklyPlan = useStore((s) => s.setWeeklyPlan);
  const updateTargets = useStore((s) => s.updateTargets);

  const [newTodo, setNewTodo] = useState("");
  const completed = todos.filter((t) => t.done).length;
  const progress = todos.length ? Math.round((completed / todos.length) * 100) : 0;

  const incomeValue = income?.income ?? 0;
  const savedValue = income?.saved ?? 0;
  const targetSave = Math.round((incomeValue * targets.incomeSavePct) / 100);

  return (
    <AppShell title="Hoje">
      <div className="mb-8">
        <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
          {new Date().toLocaleDateString("pt-BR", { weekday: "long" })}
        </p>
        <h2 className="mt-1 text-3xl font-medium tracking-tight">
          {new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "long" })}
        </h2>
        <div className="mt-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            {progress}% do dia
          </span>
          <div className="h-px flex-1 bg-border" />
        </div>
      </div>

      <Section title="To-dos do dia">
        {todos.map((t) => (
          <Card key={t.id} className="flex items-start gap-3">
            <button
              onClick={() => toggleTodo(t.id)}
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border ${
                t.done ? "border-accent bg-accent" : "border-border"
              }`}
              aria-label="Concluir"
            >
              {t.done && <Check className="h-3.5 w-3.5 text-accent-foreground" strokeWidth={2.5} />}
            </button>
            <div className="min-w-0 flex-1">
              <p className={`text-sm ${t.done ? "text-muted-foreground line-through" : ""}`}>
                {t.title}
              </p>
              {t.description && (
                <p className="mt-0.5 text-xs text-muted-foreground">{t.description}</p>
              )}
            </div>
            <button
              onClick={() => removeTodo(t.id)}
              className="text-muted-foreground hover:text-destructive"
              aria-label="Remover"
            >
              <X className="h-4 w-4" />
            </button>
          </Card>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newTodo.trim()) return;
            addTodo({ title: newTodo.trim() });
            setNewTodo("");
          }}
          className="flex items-center gap-2 rounded-xl border border-dashed border-border/70 px-4 py-3"
        >
          <Plus className="h-4 w-4 text-muted-foreground" />
          <input
            value={newTodo}
            onChange={(e) => setNewTodo(e.target.value)}
            placeholder="Adicionar to-do"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </form>
      </Section>

      <Section title="Hábitos de hoje">
        {habits.map((h) => {
          const done = h.history[date];
          return (
            <Card key={h.id} className="flex items-center justify-between">
              <p className="text-sm">{h.title}</p>
              <div className="flex gap-1">
                <button
                  onClick={() => toggleHabit(h.id, date)}
                  className={`rounded-md border px-3 py-1.5 text-[11px] uppercase tracking-wider ${
                    done === true
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  Sim
                </button>
                <button
                  onClick={() =>
                    useStore.setState((s) => ({
                      habits: s.habits.map((x) =>
                        x.id === h.id ? { ...x, history: { ...x.history, [date]: false } } : x,
                      ),
                    }))
                  }
                  className={`rounded-md border px-3 py-1.5 text-[11px] uppercase tracking-wider ${
                    done === false
                      ? "border-destructive bg-destructive text-destructive-foreground"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  Não
                </button>
              </div>
            </Card>
          );
        })}
      </Section>

      <Section title={`Finanças — ${ym}`}>
        <Card>
          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Renda
              </span>
              <input
                type="number"
                value={incomeValue || ""}
                onChange={(e) => setIncome(ym, Number(e.target.value), savedValue)}
                className="mt-1 w-full border-b border-border bg-transparent py-1 text-sm outline-none focus:border-accent"
                placeholder="0"
              />
            </label>
            <label className="block">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Guardado
              </span>
              <input
                type="number"
                value={savedValue || ""}
                onChange={(e) => setIncome(ym, incomeValue, Number(e.target.value))}
                className="mt-1 w-full border-b border-border bg-transparent py-1 text-sm outline-none focus:border-accent"
                placeholder="0"
              />
            </label>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
            <span>Meta {targets.incomeSavePct}% · R$ {targetSave}</span>
            <span className={savedValue >= targetSave && targetSave > 0 ? "text-accent" : ""}>
              {incomeValue ? Math.round((savedValue / incomeValue) * 100) : 0}%
            </span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded bg-muted">
            <div
              className="h-full bg-accent transition-all"
              style={{
                width: `${Math.min(100, incomeValue ? (savedValue / incomeValue) * 100 : 0)}%`,
              }}
            />
          </div>
        </Card>
      </Section>

      <Section title="Planejamento de longo prazo">
        <Card>
          <div className="space-y-4">
            {(["goals6m", "goals2y", "goals5y"] as const).map((key) => (
              <label key={key} className="block">
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  {key === "goals6m" ? "Metas 6 meses" : key === "goals2y" ? "Metas 2 anos" : "Metas 5 anos"}
                </span>
                <textarea
                  value={targets[key]}
                  onChange={(e) => updateTargets({ [key]: e.target.value })}
                  rows={2}
                  className="mt-1 w-full resize-none border-b border-border bg-transparent py-1 text-sm outline-none focus:border-accent"
                  placeholder="Escreva aqui…"
                />
              </label>
            ))}
          </div>
        </Card>
      </Section>

      {isSunday() && (
        <Section title="Domingo — planejar a semana">
          <Card className="flex items-center justify-between">
            <p className="text-sm">Planejar metas da semana</p>
            <button
              onClick={() => setWeeklyPlan(sundayKey, !weeklyPlan)}
              className={`flex h-5 w-5 items-center justify-center rounded-sm border ${
                weeklyPlan ? "border-accent bg-accent" : "border-border"
              }`}
            >
              {weeklyPlan && <Check className="h-3.5 w-3.5 text-accent-foreground" strokeWidth={2.5} />}
            </button>
          </Card>
        </Section>
      )}
    </AppShell>
  );
}

// trash icon unused but reserved for future inline editing
void Trash2;
  return (
    <div
      className="flex min-h-screen items-center justify-center"
      style={{ backgroundColor: "#fcfbf8" }}
    >
      <img
        data-lovable-blank-page-placeholder="REMOVE_THIS"
        src="https://cdn.gpteng.co/blank-app-v1.svg"
        alt="Your app will live here!"
      />
    </div>
  );
}
