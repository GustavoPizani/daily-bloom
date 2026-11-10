import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo, type ReactNode } from "react";
import { Check, Plus, X, Sparkles, Loader2, TrendingUp, Droplets, Utensils, Dumbbell, Sun, Target, Play } from "lucide-react";
import { AppShell, Card, Section } from "@/components/AppShell";
import { useStore, todayKey, monthKey, isSunday, currentSundayKey } from "@/lib/store";
import { HealthDashboard } from "@/components/HealthDashboard";
import { coachHealth } from "@/lib/groq";
import { useGame } from "@/lib/game/useGame";
import { XP } from "@/lib/game/engine";
import { HeroCard } from "@/components/game/HeroCard";
import { DailyQuests, WeeklyChallenges, XpChip } from "@/components/game/Quests";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hoje — Reset" },
      { name: "description", content: "Dia a dia, metas e hábitos do Desafio de 6 meses." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const date = todayKey();
  const ym = monthKey();
  const sundayKey = currentSundayKey();

  // Select raw arrays — never filter inside selector (creates new ref each render → infinite loop)
  const game = useGame();
  const allTodos       = useStore((s) => s.todos);
  const todoDone       = useStore((s) => s.todoHistory?.[date]);
  const allHabits      = useStore((s) => s.habits);
  const allMorning     = useStore((s) => s.morningChecklist);
  const todos          = allTodos.filter((t) => !t.paused).map((t) => ({ ...t, done: !!todoDone?.[t.id] }));
  const habits         = allHabits.filter((h) => !h.paused);
  const morningList    = allMorning.filter((m) => !m.paused);
  const targets        = useStore((s) => s.targets);
  const income       = useStore((s) => s.income[ym]);
  const weeklyPlan   = useStore((s) => s.weeklyPlan[sundayKey] ?? false);
  const challengeStartDate = useStore((s) => s.challengeStartDate);
  const setChallengeStartDate = useStore((s) => s.setChallengeStartDate);
  const meals        = useStore((s) => s.meals);
  const water        = useStore((s) => s.water);
  const workouts     = useStore((s) => s.workouts);
  const morning      = useStore((s) => s.morning);
  const calorieGoal  = useStore((s) => s.calorieGoal);
  const weightLog    = useStore((s) => s.weightLog);
  const bioHistory   = useStore((s) => s.bioimpedanceHistory);

  const toggleTodo   = useStore((s) => s.toggleTodo);
  const addTodo      = useStore((s) => s.addTodo);
  const removeTodo   = useStore((s) => s.removeTodo);
  const toggleHabit  = useStore((s) => s.toggleHabit);
  const setIncome    = useStore((s) => s.setIncome);
  const setWeeklyPlan = useStore((s) => s.setWeeklyPlan);

  const [newTodo, setNewTodo]   = useState("");
  const [activeTab, setActiveTab] = useState<"hoje" | "acompanhamento">("hoje");
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const completed = todos.filter((t) => t.done).length;
  const progress  = todos.length ? Math.round((completed / todos.length) * 100) : 0;
  const incomeValue = income?.income ?? 0;
  const savedValue  = income?.saved ?? 0;
  const targetSave  = Math.round((incomeValue * targets.incomeSavePct) / 100);

  const challengeDays = useMemo(() => {
    if (!challengeStartDate) return null;
    const start = new Date(challengeStartDate + "T00:00:00");
    const now = new Date(); now.setHours(0,0,0,0);
    const elapsed = Math.floor((now.getTime() - start.getTime()) / 86400000);
    const total = targets.challengeLength ?? 180;
    return { elapsed: Math.max(0, elapsed), remaining: Math.max(0, total - elapsed), total };
  }, [challengeStartDate, targets.challengeLength]);

  // ── today metrics ──────────────────────────────────────────────────────────
  const todayMeals    = meals.filter((m) => m.date === date);
  const todayCal      = todayMeals.reduce((s, m) => s + m.calories, 0);
  const todayProtein  = todayMeals.reduce((s, m) => s + m.protein, 0);
  const todayWater    = water[date] ?? 0;
  const todayWorkouts = workouts.filter((w) => w.date === date);
  const todayHabitsDone = habits.filter((h) => h.history[date] === true).length;
  const todayMorningDone = Object.values(morning[date]?.checks ?? {}).filter(Boolean).length;

  const weekStart = useMemo(() => {
    const d = new Date(); d.setDate(d.getDate() - d.getDay()); d.setHours(0,0,0,0); return d;
  }, []);
  const trainedThisWeek = new Set(
    workouts.filter((w) => new Date(w.date + "T00:00:00") >= weekStart).map((w) => w.date),
  ).size;

  // ── last 7 days activity history ──────────────────────────────────────────
  const last7Days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().slice(0, 10);
    });
  }, []);

  const dayHistory = useMemo(() =>
    last7Days.map((day) => {
      const dayMeals    = meals.filter((m) => m.date === day);
      const dayCal      = dayMeals.reduce((s, m) => s + m.calories, 0);
      const dayProtein  = dayMeals.reduce((s, m) => s + m.protein, 0);
      const dayWater    = water[day] ?? 0;
      const hasWorkout  = workouts.some((w) => w.date === day);
      const habitsDone  = habits.filter((h) => h.history[day] === true).length;
      const morningDone = Object.values(morning[day]?.checks ?? {}).filter(Boolean).length;
      const weight      = weightLog[day];
      const label       = day === date ? "Hoje" :
        new Date(day + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit" });
      return { day, label, dayCal, dayProtein, dayWater, hasWorkout, habitsDone, morningDone, weight, hasMeals: dayMeals.length > 0 };
    }), [last7Days, meals, water, workouts, habits, morning, weightLog, date]);

  const latestBio = [...bioHistory].sort((a, b) => b.date.localeCompare(a.date))[0];

  const handleAiCoach = async () => {
    setAiLoading(true);
    setAiReport(null);
    try {
      const report = await coachHealth({
        weight: weightLog[date] ?? latestBio?.weight,
        muscleKg: latestBio?.muscleKg,
        fatPct: latestBio?.fatPct,
        bmr: latestBio?.bmr,
        calorieGoal,
        todayCalories: todayCal,
        todayProtein,
        todayWater,
        workoutDaysThisWeek: trainedThisWeek,
        bioNotes: latestBio?.notes,
      });
      setAiReport(report);
    } catch {
      setAiReport("Erro ao consultar o coach. Tente novamente.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <AppShell title="Hoje">
      {/* Date header */}
      <div className="mb-5">
        <div className="flex items-baseline justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
              {new Date().toLocaleDateString("pt-BR", { weekday: "long" })}
            </p>
            <h2 className="text-2xl font-medium tracking-tight">
              {new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "long" })}
            </h2>
          </div>
          {challengeDays ? (
            <div className="text-right">
              <p className="text-2xl font-medium text-accent">{challengeDays.remaining}</p>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">dias restantes</p>
            </div>
          ) : (
            <button
              onClick={() => setChallengeStartDate(todayKey())}
              className="flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent/10 px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-accent"
            >
              <Play className="h-3 w-3" />
              Iniciar desafio
            </button>
          )}
        </div>
        {challengeDays && (
          <div className="mt-2 flex items-center gap-2">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-accent transition-all" style={{ width: `${(challengeDays.elapsed / challengeDays.total) * 100}%` }} />
            </div>
            <span className="text-[10px] text-muted-foreground shrink-0">dia {challengeDays.elapsed}/{challengeDays.total}</span>
          </div>
        )}
        <div className="mt-2 flex items-center gap-2">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }} />
          </div>
          <span className="text-[10px] text-muted-foreground shrink-0">{progress}% to-dos</span>
        </div>
      </div>

      <div className="mb-6">
        <HeroCard game={game} />
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-6 border-b border-border">
        {(["hoje", "acompanhamento"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-2.5 text-sm font-medium capitalize transition-colors ${
              activeTab === tab
                ? "border-b-2 border-accent text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab === "hoje" ? "Missões" : "Acompanhamento"}
          </button>
        ))}
      </div>

      {activeTab === "hoje" ? (
        <>
          {/* Quick metrics strip */}
          <div className="mb-6 grid grid-cols-4 gap-2">
            <MetricChip icon={<Utensils className="h-3.5 w-3.5" />} label={calorieGoal > 0 ? "Déficit" : "Kcal"} value={calorieGoal > 0 ? String(calorieGoal - todayCal) : String(todayCal)} accent={calorieGoal > 0 && calorieGoal - todayCal > 0} />
            <MetricChip icon={<Droplets className="h-3.5 w-3.5" />} label="Água" value={`${todayWater}L`} accent={todayWater >= targets.waterLiters} />
            <MetricChip icon={<Dumbbell className="h-3.5 w-3.5" />} label="Treino" value={todayWorkouts.length > 0 ? "✓" : "—"} accent={todayWorkouts.length > 0} />
            <MetricChip icon={<Sun className="h-3.5 w-3.5" />} label="Manhã" value={`${todayMorningDone}/${morningList.length}`} accent={todayMorningDone === morningList.length && morningList.length > 0} />
          </div>

          {/* To-dos */}
          <Section title="Missões do dia">
            {todos.map((t) => (
              <Card key={t.id} className="flex items-start gap-3">
                <button
                  onClick={() => toggleTodo(t.id)}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border ${t.done ? "border-accent bg-accent" : "border-border"}`}
                >
                  {t.done && <Check className="h-3.5 w-3.5 text-accent-foreground" strokeWidth={2.5} />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm ${t.done ? "text-muted-foreground line-through" : ""}`}>{t.title}</p>
                  {t.description && <p className="mt-0.5 text-xs text-muted-foreground">{t.description}</p>}
                </div>
                <XpChip xp={XP.todo} done={t.done} />
                <button onClick={() => removeTodo(t.id)} className="text-muted-foreground hover:text-destructive">
                  <X className="h-4 w-4" />
                </button>
              </Card>
            ))}
            <form
              onSubmit={(e) => { e.preventDefault(); if (!newTodo.trim()) return; addTodo({ title: newTodo.trim() }); setNewTodo(""); }}
              className="flex items-center gap-2 rounded-xl border border-dashed border-border/70 px-4 py-3"
            >
              <Plus className="h-4 w-4 text-muted-foreground" />
              <input value={newTodo} onChange={(e) => setNewTodo(e.target.value)} placeholder="Adicionar to-do" className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
            </form>
          </Section>

          {/* Habits */}
          <Section title="Juramentos (hábitos)">
            {habits.map((h) => {
              const done = h.history[date];
              return (
                <Card key={h.id} className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{h.title}</p>
                    <div className="mt-1"><XpChip xp={XP.habit} done={done === true} /></div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => toggleHabit(h.id, date)} className={`rounded-md border px-3 py-1.5 text-[11px] uppercase tracking-wider ${done === true ? "border-accent bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`}>Sim</button>
                    <button
                      onClick={() => useStore.setState((s) => ({ habits: s.habits.map((x) => x.id === h.id ? { ...x, history: { ...x.history, [date]: false } } : x) }))}
                      className={`rounded-md border px-3 py-1.5 text-[11px] uppercase tracking-wider ${done === false ? "border-destructive bg-destructive text-destructive-foreground" : "border-border text-muted-foreground"}`}
                    >Não</button>
                  </div>
                </Card>
              );
            })}
          </Section>

          <Section title="Missões automáticas">
            <DailyQuests game={game} />
          </Section>

          <Section title="Desafios da semana">
            <WeeklyChallenges game={game} />
          </Section>

          {isSunday() && (
            <Section title="Domingo — planejar a semana">
              <Card className="flex items-center justify-between">
                <p className="text-sm">Planejar metas da semana</p>
                <button onClick={() => setWeeklyPlan(sundayKey, !weeklyPlan)} className={`flex h-5 w-5 items-center justify-center rounded-sm border ${weeklyPlan ? "border-accent bg-accent" : "border-border"}`}>
                  {weeklyPlan && <Check className="h-3.5 w-3.5 text-accent-foreground" strokeWidth={2.5} />}
                </button>
              </Card>
            </Section>
          )}
        </>
      ) : (
        <>
          {/* AI Coach */}
          <Section title="Coach IA">
            <Card>
              {aiReport ? (
                <div className="space-y-3">
                  <div className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">{aiReport}</div>
                  <button onClick={() => setAiReport(null)} className="text-[10px] uppercase tracking-wider text-muted-foreground underline-offset-2 hover:underline">Nova análise</button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">Análise completa: calorias, proteína, água, treinos, peso e bioimpedância.</p>
                  <button onClick={handleAiCoach} disabled={aiLoading} className="flex w-full items-center justify-center gap-2 rounded-xl border border-accent/30 bg-accent/10 py-3 text-sm font-medium text-accent disabled:opacity-60">
                    {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    {aiLoading ? "Analisando…" : "Consultar coach IA"}
                  </button>
                </div>
              )}
            </Card>
          </Section>

          {/* Goals progress */}
          <Section title="Metas de hoje">
            <div className="grid grid-cols-2 gap-2">
              <GoalCard label="Calorias" current={todayCal} target={calorieGoal} unit="kcal" icon={<Utensils className="h-4 w-4" />} />
              <GoalCard label="Água" current={todayWater} target={targets.waterLiters} unit="L" icon={<Droplets className="h-4 w-4" />} />
              <GoalCard label="Treinos/sem" current={trainedThisWeek} target={targets.trainPerWeek} unit="dias" icon={<Dumbbell className="h-4 w-4" />} />
              <GoalCard label="Hábitos" current={todayHabitsDone} target={habits.length} unit="" icon={<Target className="h-4 w-4" />} />
            </div>
          </Section>

          {/* 7-day history */}
          <Section title="Últimos 7 dias">
            <Card className="p-0 overflow-hidden">
              <div className="divide-y divide-border/40">
                {dayHistory.map(({ day, label, dayCal, dayWater, hasWorkout, habitsDone, morningDone, weight, hasMeals }) => (
                  <div key={day} className={`flex items-center gap-3 px-4 py-3 ${day === date ? "bg-accent/5" : ""}`}>
                    <div className="w-16 shrink-0">
                      <p className={`text-xs font-medium ${day === date ? "text-accent" : "text-foreground"}`}>{label}</p>
                      {weight && <p className="text-[10px] text-muted-foreground">{weight}kg</p>}
                    </div>
                    <div className="flex flex-1 flex-wrap gap-1.5">
                      <DayBadge active={hasMeals} label={dayCal > 0 ? `${dayCal}kcal` : "—"} icon="🍽" />
                      <DayBadge active={dayWater >= targets.waterLiters} label={`${dayWater}L`} icon="💧" />
                      <DayBadge active={hasWorkout} label="treino" icon="💪" />
                      <DayBadge active={morningDone > 0} label={`manhã ${morningDone}`} icon="☀️" />
                      <DayBadge active={habitsDone === habits.length && habits.length > 0} label={`${habitsDone}/${habits.length} háb.`} icon="✓" />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </Section>

          {/* Finances */}
          <Section title={`Finanças — ${ym}`}>
            <Card>
              <div className="grid grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Renda</span>
                  <input type="number" value={incomeValue || ""} onChange={(e) => setIncome(ym, Number(e.target.value), savedValue)} className="mt-1 w-full border-b border-border bg-transparent py-1 text-sm outline-none focus:border-accent" placeholder="0" />
                </label>
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Guardado</span>
                  <input type="number" value={savedValue || ""} onChange={(e) => setIncome(ym, incomeValue, Number(e.target.value))} className="mt-1 w-full border-b border-border bg-transparent py-1 text-sm outline-none focus:border-accent" placeholder="0" />
                </label>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                <span>Meta {targets.incomeSavePct}% · R$ {targetSave}</span>
                <span className={savedValue >= targetSave && targetSave > 0 ? "text-accent" : ""}>{incomeValue ? Math.round((savedValue / incomeValue) * 100) : 0}%</span>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded bg-muted">
                <div className="h-full bg-accent transition-all" style={{ width: `${Math.min(100, incomeValue ? (savedValue / incomeValue) * 100 : 0)}%` }} />
              </div>
            </Card>
          </Section>

          {/* Body evolution chart */}
          <HealthDashboard />
        </>
      )}
    </AppShell>
  );
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function MetricChip({ icon, label, value, accent }: { icon: ReactNode; label: string; value: string; accent?: boolean }) {
  return (
    <div className={`flex flex-col items-center gap-1 rounded-xl border py-3 text-center transition-colors ${accent ? "border-accent/40 bg-accent/10 text-accent" : "border-border/60 text-muted-foreground"}`}>
      {icon}
      <span className="text-[10px] uppercase tracking-wider">{label}</span>
      <span className="text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

function GoalCard({ label, current, target, unit, icon }: { label: string; current: number; target: number; unit: string; icon: ReactNode }) {
  const pct = target > 0 ? Math.min((current / target) * 100, 100) : 0;
  const over = current > target && target > 0;
  return (
    <div className="rounded-xl border border-border/60 bg-card p-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
        <span className={over ? "text-destructive" : "text-muted-foreground"}>{icon}</span>
      </div>
      <p className="mt-1 text-xl font-medium">{current}<span className="text-xs text-muted-foreground ml-1">{unit}</span></p>
      <p className="text-[10px] text-muted-foreground">meta: {target}{unit}</p>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
        <div className={`h-full rounded-full transition-all ${over ? "bg-destructive" : "bg-accent"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function DayBadge({ active, label, icon }: { active: boolean; label: string; icon: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] ${active ? "bg-accent/15 text-accent" : "bg-muted/50 text-muted-foreground"}`}>
      {icon} {label}
    </span>
  );
}

void TrendingUp; // available for future use
