import { createFileRoute } from "@tanstack/react-router";
import { Plus, X, Search, Loader2, Flame, ChevronLeft, Check, Pencil, Trash2, CheckCircle2 } from "lucide-react";
import { useMemo, useState } from "react";
import { AppShell, Card, Section } from "@/components/AppShell";
import { useStore, todayKey, type WorkoutTemplate } from "@/lib/store";
import { exerciseLibrary, type Exercise } from "@/lib/exercises";
import { translateExerciseName } from "@/lib/exerciseTranslation";
import { estimateWorkoutCalories, translateExerciseNames, type CalorieResult } from "@/lib/groq";
import {
  fetchByBodyPart,
  isApiConfigured,
  ORDERED_BODY_PARTS,
  BODY_PART_MAP,
  type ApiExercise,
} from "@/lib/exerciseApi";

export const Route = createFileRoute("/workout")({
  head: () => ({ meta: [{ title: "Treinos — Nordic" }] }),
  component: WorkoutPage,
});

// ─── helpers ──────────────────────────────────────────────────────────────────

function findExercise(name: string) {
  for (const g of exerciseLibrary) {
    const ex = g.exercises.find((e) => e.name === name);
    if (ex) return { group: g, ex };
  }
  return null;
}

function ExerciseThumbnail({ name, size = 56 }: { name: string; size?: number }) {
  const gifCache = useStore((s) => s.exerciseGifCache);
  const found = findExercise(name);
  const gifUrl = gifCache[name] ?? found?.ex.gifUrl;
  const bgColor = found?.group.color ?? "var(--muted)";
  const letter = found?.group.name?.[0] ?? name[0]?.toUpperCase() ?? "?";

  return (
    <div
      className="shrink-0 overflow-hidden rounded-xl"
      style={{ width: size, height: size, background: bgColor }}
    >
      {gifUrl ? (
        <img
          src={gifUrl}
          alt={name}
          className="h-full w-full object-cover"
          onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-bold text-base text-white/40">
          {letter}
        </div>
      )}
    </div>
  );
}

// ─── template card ────────────────────────────────────────────────────────────

function TemplateCard({
  tpl,
  progress,
  isActive,
  onStart,
  onDelete,
}: {
  tpl: WorkoutTemplate;
  progress: number;
  isActive: boolean;
  onStart: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
      <button onClick={() => onStart(tpl.id)} className="w-full text-left">
        <div className="flex items-center gap-3 p-4">
          {/* Progress ring */}
          <div className="relative shrink-0">
            <svg width="48" height="48" viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="20" fill="none" stroke="var(--muted)" strokeWidth="3" />
              <circle
                cx="24" cy="24" r="20" fill="none"
                stroke={isActive ? "var(--accent)" : "var(--border)"}
                strokeWidth="3"
                strokeDasharray={String(2 * Math.PI * 20)}
                strokeDashoffset={String(2 * Math.PI * 20 * (1 - progress))}
                strokeLinecap="round"
                transform="rotate(-90 24 24)"
                style={{ transition: "stroke-dashoffset 0.4s ease" }}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[10px] font-medium">
              {Math.round(progress * 100)}%
            </span>
          </div>
          {/* Info */}
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm">{tpl.name}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {tpl.exercises.length} exercício{tpl.exercises.length !== 1 ? "s" : ""}
              {isActive && <span className="ml-2 text-accent">· Em andamento</span>}
            </p>
          </div>
          {/* Thumbnails */}
          <div className="flex -space-x-2 shrink-0">
            {tpl.exercises.slice(0, 3).map((name) => {
              const found = findExercise(name);
              return (
                <div
                  key={name}
                  className="h-8 w-8 overflow-hidden rounded-full border-2 border-card"
                  style={{ background: found?.group.color ?? "var(--muted)" }}
                >
                  {found?.ex.gifUrl && (
                    <img
                      src={found.ex.gifUrl}
                      alt={name}
                      className="h-full w-full object-cover"
                      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                    />
                  )}
                </div>
              );
            })}
            {tpl.exercises.length > 3 && (
              <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-card bg-muted text-[9px] font-medium text-muted-foreground">
                +{tpl.exercises.length - 3}
              </div>
            )}
          </div>
        </div>
        <div className="border-t border-border/40 px-4 py-2">
          <p className="truncate text-[11px] text-muted-foreground">
            {tpl.exercises.slice(0, 4).join(" · ")}
            {tpl.exercises.length > 4 && ` · +${tpl.exercises.length - 4}`}
          </p>
        </div>
      </button>
      <div className="flex justify-end border-t border-border/40 px-4 py-2">
        <button
          onClick={() => onDelete(tpl.id)}
          className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-3 w-3" /> Excluir ficha
        </button>
      </div>
    </div>
  );
}

// ─── main page ────────────────────────────────────────────────────────────────

type PageView = "panel" | "session";

function WorkoutPage() {
  const date = todayKey();
  const workouts = useStore((s) => s.workouts);
  const templates = useStore((s) => s.workoutTemplates);
  const targets = useStore((s) => s.targets);
  const profile = useStore((s) => s.profile);
  const weightLog = useStore((s) => s.weightLog);
  const addWorkout = useStore((s) => s.addWorkout);
  const removeWorkout = useStore((s) => s.removeWorkout);
  const addWorkoutTemplate = useStore((s) => s.addWorkoutTemplate);
  const removeWorkoutTemplate = useStore((s) => s.removeWorkoutTemplate);
  const cacheExerciseGif = useStore((s) => s.cacheExerciseGif);

  const [view, setView] = useState<PageView>("panel");
  const [activeTemplate, setActiveTemplate] = useState<string | null>(null);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [calorieResult, setCalorieResult] = useState<CalorieResult | null>(null);
  const [calorieLoading, setCalorieLoading] = useState(false);
  const [manualForm, setManualForm] = useState({ exercise: "", sets: "", reps: "", load: "" });
  const [sessionStartMs, setSessionStartMs] = useState<number | null>(null);

  const today = workouts.filter((w) => w.date === date);
  const tonnage = today.reduce((acc, w) => acc + w.sets * w.reps * w.load, 0);

  const weekStart = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - d.getDay());
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);
  const trainedDays = new Set(
    workouts.filter((w) => new Date(w.date).getTime() >= weekStart).map((w) => w.date),
  ).size;

  const handleStartTemplate = (templateId: string) => {
    const tpl = templates.find((t) => t.id === templateId);
    if (!tpl) return;
    const alreadyAdded = new Set(today.map((w) => w.exercise));
    tpl.exercises.forEach((name) => {
      if (!alreadyAdded.has(name)) {
        addWorkout({ date, exercise: name, sets: 0, reps: 0, load: 0 });
      }
    });
    setActiveTemplate(templateId);
    setSessionStartMs(Date.now());
    setView("session");
    setCalorieResult(null);
  };

  const handleCalorieEstimate = async () => {
    if (today.length === 0) return;
    setCalorieLoading(true);
    setCalorieResult(null);
    const durationMin = sessionStartMs
      ? Math.max(1, Math.round((Date.now() - sessionStartMs) / 60000))
      : 60;
    const weight = weightLog[date] ?? profile.weight;
    try {
      const result = await estimateWorkoutCalories({
        entries: today,
        durationMin,
        weight,
        heightCm: profile.heightCm,
        age: profile.age,
        sex: profile.sex,
      });
      setCalorieResult(result);
    } catch {
      setCalorieResult({ range: "—", note: "Não foi possível estimar o gasto calórico." });
    } finally {
      setCalorieLoading(false);
    }
  };

  // ── panel view ──────────────────────────────────────────────────────────────
  if (view === "panel") {
    return (
      <AppShell title="Treinos">
        {/* Weekly progress */}
        <Section title="Semana">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-3xl font-medium">
                  {trainedDays}
                  <span className="text-lg text-muted-foreground">/{targets.trainPerWeek}</span>
                </p>
                <p className="mt-1 text-[11px] uppercase tracking-wider text-muted-foreground">
                  Treinos nesta semana
                </p>
              </div>
              <div className="flex gap-1">
                {Array.from({ length: targets.trainPerWeek }).map((_, i) => (
                  <div key={i} className={`h-8 w-2 rounded-full ${i < trainedDays ? "bg-accent" : "bg-muted"}`} />
                ))}
              </div>
            </div>
          </Card>
        </Section>

        {/* Workout templates */}
        <Section
          title="Minhas fichas"
          action={
            <button
              onClick={() => setBuilderOpen(true)}
              className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-accent hover:opacity-80"
            >
              <Plus className="h-3.5 w-3.5" /> Nova ficha
            </button>
          }
        >
          {templates.length === 0 ? (
            <button
              onClick={() => setBuilderOpen(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 py-8 text-sm text-muted-foreground hover:text-foreground"
            >
              <Plus className="h-4 w-4" /> Criar primeira ficha de treino
            </button>
          ) : (
            templates.map((tpl) => {
              const doneToday = today.filter(
                (w) => tpl.exercises.includes(w.exercise) && (w.sets > 0 || w.reps > 0),
              ).length;
              const progress = tpl.exercises.length > 0 ? doneToday / tpl.exercises.length : 0;
              const isActive = today.some((w) => tpl.exercises.includes(w.exercise));
              return <TemplateCard key={tpl.id} tpl={tpl} progress={progress} isActive={isActive} onStart={handleStartTemplate} onDelete={removeWorkoutTemplate} />;
            })
          )}
        </Section>

        {/* Quick manual entry */}
        {today.length > 0 && (
          <Section title="Hoje (avulso)">
            <Card>
              <div className="space-y-2">
                {today.map((w) => (
                  <div key={w.id} className="flex items-center gap-2 text-sm">
                    <ExerciseThumbnail name={w.exercise} size={32} />
                    <span className="flex-1 truncate">{w.exercise}</span>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {w.sets}×{w.reps} · {w.load}kg
                    </span>
                    <button onClick={() => removeWorkout(w.id)} className="text-muted-foreground hover:text-destructive">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          </Section>
        )}

        {/* Builder modal */}
        {builderOpen && (
          <TemplateBuilder
            onClose={() => setBuilderOpen(false)}
            onSave={(name, exercises) => {
              addWorkoutTemplate(name, exercises);
              setBuilderOpen(false);
            }}
          />
        )}
      </AppShell>
    );
  }

  // ── session view ────────────────────────────────────────────────────────────
  const tpl = templates.find((t) => t.id === activeTemplate);

  return (
    <AppShell title={tpl?.name ?? "Treino de hoje"}>
      {/* Back to panel */}
      <button
        onClick={() => setView("panel")}
        className="mb-6 flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" /> Minhas fichas
      </button>

      {/* Stats bar */}
      <div className="mb-6 flex items-center gap-4 text-center">
        <div>
          <p className="text-xl font-medium">{today.length}</p>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Exercícios</p>
        </div>
        <div className="h-8 w-px bg-border" />
        <div>
          <p className="text-xl font-medium">{tonnage}kg</p>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Volume total</p>
        </div>
        <div className="h-8 w-px bg-border" />
        <div>
          <p className="text-xl font-medium">
            {today.reduce((acc, w) => acc + w.sets, 0)}
          </p>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Séries</p>
        </div>
      </div>

      {/* Exercise list with inline editing */}
      <Section
        title="Exercícios"
        action={
          <button
            onClick={() => setLibraryOpen(true)}
            className="text-[11px] uppercase tracking-wider text-accent hover:opacity-80"
          >
            + Adicionar
          </button>
        }
      >
        {today.map((w) => (
          <WorkoutEntryCard
            key={w.id}
            entry={w}
            onRemove={() => removeWorkout(w.id)}
          />
        ))}
        {today.length === 0 && (
          <Card>
            <p className="text-center text-sm text-muted-foreground py-4">
              Nenhum exercício ainda. Adicione da biblioteca.
            </p>
          </Card>
        )}
      </Section>

      {/* Manual quick-add */}
      <Section title="Registro avulso">
        <Card>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!manualForm.exercise.trim()) return;
              addWorkout({
                date,
                exercise: manualForm.exercise.trim(),
                sets: Number(manualForm.sets) || 0,
                reps: Number(manualForm.reps) || 0,
                load: Number(manualForm.load) || 0,
              });
              setManualForm({ exercise: "", sets: "", reps: "", load: "" });
              setCalorieResult(null);
            }}
            className="space-y-3"
          >
            <input
              value={manualForm.exercise}
              onChange={(e) => setManualForm({ ...manualForm, exercise: e.target.value })}
              placeholder="Nome do exercício"
              className="w-full border-b border-border bg-transparent py-1 text-sm outline-none focus:border-accent"
            />
            <div className="grid grid-cols-3 gap-2">
              {(["sets", "reps", "load"] as const).map((k) => (
                <input
                  key={k}
                  type="number"
                  value={manualForm[k]}
                  onChange={(e) => setManualForm({ ...manualForm, [k]: e.target.value })}
                  placeholder={k === "sets" ? "Séries" : k === "reps" ? "Reps" : "Carga"}
                  className="border-b border-border bg-transparent py-1 text-center text-sm outline-none focus:border-accent"
                />
              ))}
            </div>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-border py-2 text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5" /> Registrar
            </button>
          </form>
        </Card>
      </Section>

      {/* Finish workout + auto calorie estimate */}
      {today.length > 0 && (
        <Section title="Finalizar treino">
          <Card>
            {calorieResult ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10">
                    <Flame className="h-5 w-5 text-accent" strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="text-2xl font-semibold">{calorieResult.range}</p>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Fisiologista IA</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed border-l-2 border-accent/30 pl-3">
                  {calorieResult.note}
                </p>
                {sessionStartMs && (
                  <p className="text-[10px] text-muted-foreground">
                    Duração: {Math.max(1, Math.round((Date.now() - sessionStartMs) / 60000))} min
                    {" · "}Volume: {tonnage}kg
                  </p>
                )}
                <button
                  onClick={() => { setCalorieResult(null); handleCalorieEstimate(); }}
                  className="text-[10px] uppercase tracking-wider text-muted-foreground underline-offset-2 hover:underline"
                >
                  Recalcular
                </button>
              </div>
            ) : calorieLoading ? (
              <div className="flex flex-col items-center gap-3 py-4">
                <div className="flex items-center gap-2 text-accent">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="text-sm font-medium">Fisiologista IA calculando…</span>
                </div>
                <p className="text-xs text-center text-muted-foreground">
                  Analisando volume, densidade e carga do seu treino
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="rounded-lg bg-muted/40 px-3 py-2">
                    <p className="text-lg font-semibold">{tonnage}kg</p>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Volume total</p>
                  </div>
                  <div className="rounded-lg bg-muted/40 px-3 py-2">
                    <p className="text-lg font-semibold">
                      {sessionStartMs ? Math.max(1, Math.round((Date.now() - sessionStartMs) / 60000)) : "—"}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Minutos</p>
                  </div>
                </div>
                <button
                  onClick={handleCalorieEstimate}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3.5 text-sm font-semibold uppercase tracking-wider text-accent-foreground"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Finalizar e calcular gasto calórico
                </button>
                <p className="text-center text-[10px] text-muted-foreground">
                  A IA usará seus dados de perfil para uma estimativa precisa
                </p>
              </div>
            )}
          </Card>
        </Section>
      )}

      {/* Library modal */}
      {libraryOpen && (
        <ExerciseLibrary
          onClose={() => setLibraryOpen(false)}
          onAdd={(exercises) => {
            exercises.forEach((ex) => {
              const ptName = translateExerciseName(ex.name);
              if (ex.gifUrl) cacheExerciseGif(ptName, ex.gifUrl);
              const alreadyAdded = useStore.getState().workouts.some(
                (w) => w.date === date && w.exercise === ptName,
              );
              if (!alreadyAdded) addWorkout({ date, exercise: ptName, sets: 0, reps: 0, load: 0 });
            });
            setLibraryOpen(false);
          }}
        />
      )}
    </AppShell>
  );
}

// ─── workout entry card with inline editing ────────────────────────────────────

function WorkoutEntryCard({
  entry,
  onRemove,
}: {
  entry: { id: string; exercise: string; sets: number; reps: number; load: number };
  onRemove: () => void;
}) {
  const updateWorkout = useStore((s) => s.addWorkout); // we'll use setState directly
  const [editing, setEditing] = useState(false);
  const [vals, setVals] = useState({
    sets: String(entry.sets || ""),
    reps: String(entry.reps || ""),
    load: String(entry.load || ""),
  });

  const save = () => {
    useStore.setState((s) => ({
      workouts: s.workouts.map((w) =>
        w.id === entry.id
          ? { ...w, sets: Number(vals.sets) || 0, reps: Number(vals.reps) || 0, load: Number(vals.load) || 0 }
          : w,
      ),
    }));
    setEditing(false);
  };

  void updateWorkout;

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
      <div className="flex items-center gap-3 p-3">
        <ExerciseThumbnail name={entry.exercise} size={52} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{entry.exercise}</p>
          {!editing && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {entry.sets > 0 || entry.reps > 0
                ? `${entry.sets} séries × ${entry.reps} reps · ${entry.load}kg`
                : <span className="text-accent">Toque para registrar</span>}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={() => setEditing((v) => !v)} className="text-muted-foreground hover:text-foreground">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button onClick={onRemove} className="text-muted-foreground hover:text-destructive">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {editing && (
        <div className="border-t border-border/40 px-3 pb-3 pt-2">
          <div className="grid grid-cols-3 gap-2">
            {(["sets", "reps", "load"] as const).map((k) => (
              <div key={k}>
                <p className="mb-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                  {k === "sets" ? "Séries" : k === "reps" ? "Reps" : "Carga (kg)"}
                </p>
                <input
                  type="number"
                  value={vals[k]}
                  onChange={(e) => setVals({ ...vals, [k]: e.target.value })}
                  className="w-full rounded-md border border-border bg-transparent px-2 py-1.5 text-center text-sm outline-none focus:border-accent"
                />
              </div>
            ))}
          </div>
          <button
            onClick={save}
            className="mt-3 w-full rounded-md bg-accent py-2 text-xs font-medium uppercase tracking-wider text-accent-foreground"
          >
            Salvar
          </button>
        </div>
      )}
    </div>
  );
}

// ─── template builder ──────────────────────────────────────────────────────────

function TemplateBuilder({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (name: string, exercises: string[]) => void;
}) {
  const cacheExerciseGif = useStore((s) => s.cacheExerciseGif);
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<string[]>([]); // exercise names in order
  const [libraryOpen, setLibraryOpen] = useState(false);

  const removeExercise = (exName: string) =>
    setSelected((prev) => prev.filter((n) => n !== exName));

  const handleSave = () => {
    if (!name.trim() || selected.length === 0) return;
    onSave(name.trim(), selected);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-border bg-background">

        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Nova ficha</p>
            <h3 className="text-base font-medium">Criar treino</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Name */}
          <div>
            <label className="block text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2">
              Nome da ficha
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Peito + Tríceps"
              className="w-full border-b border-border bg-transparent py-2 text-base outline-none focus:border-accent"
              autoFocus
            />
          </div>

          {/* Exercises */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                Exercícios ({selected.length})
              </label>
              <button
                onClick={() => setLibraryOpen(true)}
                className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-accent"
              >
                <Plus className="h-3 w-3" /> Adicionar
              </button>
            </div>

            {selected.length === 0 ? (
              <button
                onClick={() => setLibraryOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 py-6 text-sm text-muted-foreground hover:text-foreground"
              >
                <Plus className="h-4 w-4" /> Escolher exercícios
              </button>
            ) : (
              <div className="space-y-2">
                {selected.map((exName) => (
                  <div key={exName} className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3">
                    <ExerciseThumbnail name={exName} size={44} />
                    <p className="flex-1 text-sm truncate">{exName}</p>
                    <button onClick={() => removeExercise(exName)} className="text-muted-foreground hover:text-destructive">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            onClick={handleSave}
            disabled={!name.trim() || selected.length === 0}
            className="w-full rounded-xl bg-accent py-3 text-sm font-medium uppercase tracking-wider text-accent-foreground disabled:opacity-30"
          >
            Salvar ficha
          </button>
        </div>
      </div>

      {libraryOpen && (
        <ExerciseLibrary
          onClose={() => setLibraryOpen(false)}
          onAdd={(exercises) => {
            exercises.forEach((ex) => {
              if (ex.gifUrl) cacheExerciseGif(translateExerciseName(ex.name), ex.gifUrl);
            });
            setSelected((prev) => {
              const existing = new Set(prev);
              const toAdd = exercises
                .map((e) => translateExerciseName(e.name))
                .filter((n) => !existing.has(n));
              return [...prev, ...toAdd];
            });
            setLibraryOpen(false);
          }}
        />
      )}
    </div>
  );
}

// ─── exercise library ──────────────────────────────────────────────────────────

function apiToExercise(ex: ApiExercise): Exercise {
  return {
    id: ex.id,
    name: ex.name,
    muscles: [ex.target, ...ex.secondaryMuscles],
    gifUrl: ex.gifUrl,
    bodyPart: ex.bodyPart,
    equipment: ex.equipment,
  };
}

function ExerciseLibrary({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (exercises: Exercise[]) => void;
}) {
  const useApi = isApiConfigured();

  const [view, setView] = useState<"groups" | "exercises">("groups");
  const [activeBodyPart, setActiveBodyPart] = useState<string | null>(null);
  const [apiExercises, setApiExercises] = useState<ApiExercise[]>([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  // Map<exerciseId, Exercise> to track selected with full data
  const [selected, setSelected] = useState<Map<string, Exercise>>(new Map());
  const [query, setQuery] = useState("");
  const [nameMap, setNameMap] = useState<Record<string, string>>({});

  const activeLabel = useApi
    ? (BODY_PART_MAP[activeBodyPart ?? ""]?.label ?? activeBodyPart ?? "")
    : exerciseLibrary.find((g) => g.id === activeBodyPart)?.name ?? "";

  const activeColor = useApi
    ? (BODY_PART_MAP[activeBodyPart ?? ""]?.color ?? "var(--muted)")
    : exerciseLibrary.find((g) => g.id === activeBodyPart)?.color ?? "var(--muted)";

  const handleSelectGroup = async (bodyPart: string) => {
    setActiveBodyPart(bodyPart);
    setQuery("");
    setView("exercises");
    setApiError(null);

    if (useApi) {
      setLoading(true);
      setApiExercises([]);
      try {
        const data = await fetchByBodyPart(bodyPart);
        setApiExercises(data);
        // Translate names via Groq in background (non-blocking)
        translateExerciseNames(data.map((e) => e.name))
          .then((map) => setNameMap((prev) => ({ ...prev, ...map })))
          .catch(() => {/* fallback to word-substitution */});
      } catch (err) {
        setApiError("Erro ao carregar exercícios. Tente novamente.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
  };

  const toggleExercise = (ex: Exercise) =>
    setSelected((prev) => {
      const next = new Map(prev);
      next.has(ex.id) ? next.delete(ex.id) : next.set(ex.id, ex);
      return next;
    });

  const handleAdd = () => {
    onAdd(Array.from(selected.values()));
  };

  // exercises shown in the list view
  const listExercises: Exercise[] = useApi
    ? apiExercises
        .filter((e) => {
          const q = query.toLowerCase();
          const ptName = nameMap[e.name] ?? translateExerciseName(e.name);
          return e.name.toLowerCase().includes(q) || ptName.toLowerCase().includes(q);
        })
        .map(apiToExercise)
    : (exerciseLibrary.find((g) => g.id === activeBodyPart)?.exercises ?? []).filter((e) => {
        const q = query.toLowerCase();
        return e.name.toLowerCase().includes(q) || translateExerciseName(e.name).toLowerCase().includes(q);
      });

  // groups shown in the grid view
  const groups: { id: string; name: string; color: string; count: number }[] = useApi
    ? ORDERED_BODY_PARTS.map((bp) => ({
        id: bp,
        name: BODY_PART_MAP[bp]?.label ?? bp,
        color: BODY_PART_MAP[bp]?.color ?? "var(--muted)",
        count: Array.from(selected.values()).filter((e) => e.bodyPart === bp).length,
      }))
    : exerciseLibrary.map((g) => ({
        id: g.id,
        name: g.name,
        color: g.color,
        count: g.exercises.filter((e) => selected.has(e.id)).length,
      }));

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-border bg-background">

        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            {view === "exercises" && (
              <button onClick={() => setView("groups")} className="text-muted-foreground hover:text-foreground">
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Biblioteca</p>
              <h3 className="text-base font-medium capitalize">
                {view === "groups" ? "Exercícios" : activeLabel}
              </h3>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        {view === "exercises" && (
          <div className="flex items-center gap-2 border-b border-border px-5 py-3">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar exercício"
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              autoFocus
            />
          </div>
        )}

        {selected.size > 0 && (
          <div className="border-b border-border px-5 py-2">
            <span className="text-xs font-medium text-accent">Selecionado: {selected.size}</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {view === "groups" ? (
            <div className="grid grid-cols-2 gap-3 p-4">
              {groups.map((group) => (
                <button
                  key={group.id}
                  onClick={() => handleSelectGroup(group.id)}
                  className="relative overflow-hidden rounded-2xl text-left"
                  style={{ background: group.color, minHeight: 110 }}
                >
                  <div className="absolute right-0 top-0 h-24 w-24 translate-x-6 -translate-y-6 rounded-full bg-white opacity-10" />
                  <div className="relative p-4">
                    <p className="text-xl font-bold text-white">{group.name}</p>
                    <p className="mt-1 text-[11px] text-white/50">
                      {useApi ? "ExerciseDB" : `${exerciseLibrary.find((g) => g.id === group.id)?.exercises.length ?? 0} exercícios`}
                    </p>
                    {group.count > 0 && (
                      <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5">
                        <Check className="h-2.5 w-2.5 text-accent-foreground" />
                        <span className="text-[10px] font-medium text-accent-foreground">{group.count}</span>
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin text-accent" />
              <p className="text-sm">Carregando exercícios…</p>
            </div>
          ) : apiError ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground">
              <p className="text-sm text-destructive">{apiError}</p>
              <button
                onClick={() => handleSelectGroup(activeBodyPart!)}
                className="text-xs uppercase tracking-wider text-accent"
              >
                Tentar novamente
              </button>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {listExercises.map((ex) => {
                const isSelected = selected.has(ex.id);
                return (
                  <button
                    key={ex.id}
                    onClick={() => toggleExercise(ex)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/30"
                  >
                    <div
                      className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl"
                      style={{ background: activeColor }}
                    >
                      {ex.gifUrl ? (
                        <img
                          src={ex.gifUrl}
                          alt={ex.name}
                          className="h-full w-full object-cover"
                          onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                        />
                      ) : (
                        <span className="text-base font-bold text-white/40 capitalize">
                          {activeLabel[0] ?? "?"}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium leading-snug capitalize">{nameMap[ex.name] ?? translateExerciseName(ex.name)}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground truncate capitalize">
                        {ex.muscles.slice(0, 3).join(" · ")}
                      </p>
                      {ex.equipment && (
                        <p className="mt-0.5 text-[10px] text-muted-foreground/60 capitalize">{ex.equipment}</p>
                      )}
                    </div>
                    <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${isSelected ? "border-accent bg-accent" : "border-border/60"}`}>
                      {isSelected && <Check className="h-3.5 w-3.5 text-accent-foreground" strokeWidth={2.5} />}
                    </div>
                  </button>
                );
              })}
              {listExercises.length === 0 && !loading && (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  Nenhum exercício encontrado.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex gap-3 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            onClick={() => setSelected(new Map())}
            disabled={selected.size === 0}
            className="flex-1 rounded-xl border border-border py-3 text-xs font-medium uppercase tracking-wider text-muted-foreground disabled:opacity-30"
          >
            Limpar
          </button>
          <button
            onClick={handleAdd}
            disabled={selected.size === 0}
            className="flex-1 rounded-xl bg-accent py-3 text-xs font-medium uppercase tracking-wider text-accent-foreground disabled:opacity-30"
          >
            Adicionar {selected.size > 0 ? `(${selected.size})` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}
