import { createFileRoute } from "@tanstack/react-router";
import { Plus, X, Search, Loader2, ChevronLeft, Check, Trash2, Timer, Pencil, Copy } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppShell, Card, Section } from "@/components/AppShell";
import { useStore, todayKey, type WorkoutTemplate, type ExerciseConfig } from "@/lib/store";
import { translateExerciseName } from "@/lib/exerciseTranslation";
import { translateExerciseNames } from "@/lib/groq";
import {
  BODY_PARTS,
  getExercisesByBodyPart,
  getExerciseImages,
  getBodyPartForExercise,
  type FreeExercise,
} from "@/lib/freeExerciseDb";

export const Route = createFileRoute("/workout")({
  head: () => ({ meta: [{ title: "Treinos — Nordic" }] }),
  component: WorkoutPage,
});

// ─── types ────────────────────────────────────────────────────────────────────

type SessionSet = { reps: number; load: number };
type SelectedEx = { name: string; targetSets: number; targetReps: number; restSeconds: number };
type PageView = "panel" | "session";

const DEFAULT_CONFIG: ExerciseConfig = { targetSets: 3, targetReps: 12, restSeconds: 90 };

function formatTime(secs: number) {
  const m = Math.floor(secs / 60).toString().padStart(2, "0");
  const s = (secs % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function ExerciseThumbnail({ name, size = 56 }: { name: string; size?: number }) {
  const gifCache = useStore((s) => s.exerciseGifCache);
  const imgUrl = gifCache[name];
  const letter = name[0]?.toUpperCase() ?? "?";

  return (
    <div
      className="shrink-0 overflow-hidden rounded-xl bg-muted"
      style={{ width: size, height: size }}
    >
      {imgUrl ? (
        <img
          src={imgUrl}
          alt={name}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-bold text-base text-white/40">
          {letter}
        </div>
      )}
    </div>
  );
}

// ─── stat circle ──────────────────────────────────────────────────────────────

function StatCircle({
  value,
  label,
  accent = false,
}: {
  value: string | number;
  label: string;
  accent?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className={`flex h-[88px] w-[88px] items-center justify-center rounded-full border-4 ${
          accent ? "border-accent" : "border-border/60"
        }`}
      >
        <span
          className={`text-xl font-bold leading-tight text-center ${
            accent ? "text-accent" : ""
          }`}
        >
          {value}
        </span>
      </div>
      <p className="max-w-[80px] text-center text-[10px] uppercase leading-tight tracking-wider text-muted-foreground">
        {label}
      </p>
    </div>
  );
}

// ─── template card ────────────────────────────────────────────────────────────

function TemplateCard({
  tpl,
  progress,
  onStart,
  onDelete,
  onEdit,
  onDuplicate,
}: {
  tpl: WorkoutTemplate;
  progress: number;
  onStart: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (id: string) => void;
  onDuplicate: (id: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
      <button onClick={() => onStart(tpl.id)} className="w-full text-left">
        <div className="flex items-center gap-3 p-4">
          <div className="relative shrink-0">
            <svg width="48" height="48" viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="20" fill="none" stroke="var(--muted)" strokeWidth="3" />
              <circle
                cx="24"
                cy="24"
                r="20"
                fill="none"
                stroke={progress > 0 ? "var(--accent)" : "var(--border)"}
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
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm">{tpl.name}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {tpl.exercises.length} exercício{tpl.exercises.length !== 1 ? "s" : ""}
            </p>
          </div>
          <div className="flex -space-x-2 shrink-0">
            {tpl.exercises.slice(0, 3).map((exName) => (
              <div key={exName} className="h-8 w-8 overflow-hidden rounded-full border-2 border-card">
                <ExerciseThumbnail name={exName} size={32} />
              </div>
            ))}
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
      <div className="flex items-center justify-between border-t border-border/40 px-4 py-2">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onEdit(tpl.id)}
            className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground"
          >
            <Pencil className="h-3 w-3" /> Editar
          </button>
          <button
            onClick={() => onDuplicate(tpl.id)}
            className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground"
          >
            <Copy className="h-3 w-3" /> Duplicar
          </button>
        </div>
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

// ─── active session ────────────────────────────────────────────────────────────

function ActiveSession({
  template,
  sessionStartMs,
  onBack,
  onFinish,
}: {
  template: WorkoutTemplate;
  sessionStartMs: number;
  onBack: () => void;
  onFinish: (allSets: Record<number, SessionSet[]>) => void;
}) {
  const workouts = useStore((s) => s.workouts);
  const gifCache = useStore((s) => s.exerciseGifCache);

  const [exIdx, setExIdx] = useState(0);
  const [allSets, setAllSets] = useState<Record<number, SessionSet[]>>({});
  const [restSecs, setRestSecs] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [loadInput, setLoadInput] = useState("");
  const [repsInput, setRepsInput] = useState("");

  const { exercises, configs = {} } = template;
  const currentName = exercises[exIdx] ?? "";
  const config: ExerciseConfig = configs[currentName] ?? DEFAULT_CONFIG;
  const doneSets = allSets[exIdx] ?? [];

  const recommendedLoad = useMemo(() => {
    const latest = workouts
      .filter((w) => w.exercise === currentName && w.load > 0)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    return latest?.load ?? 0;
  }, [workouts, currentName]);

  // Track latest recommendedLoad in a ref so we can read it inside the exIdx effect
  // without adding it to the dep array (we only want to reset inputs on navigation)
  const recommendedLoadRef = useRef(recommendedLoad);
  useEffect(() => {
    recommendedLoadRef.current = recommendedLoad;
  });
  const configRef = useRef(config);
  useEffect(() => {
    configRef.current = config;
  });

  // Reset inputs when navigating to a different exercise
  useEffect(() => {
    const load = recommendedLoadRef.current;
    const reps = configRef.current.targetReps;
    setLoadInput(load > 0 ? String(load) : "");
    setRepsInput(String(reps));
    setRestSecs(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exIdx]);

  // Elapsed timer
  useEffect(() => {
    const id = setInterval(
      () => setElapsed(Math.floor((Date.now() - sessionStartMs) / 1000)),
      1000,
    );
    return () => clearInterval(id);
  }, [sessionStartMs]);

  // Rest countdown
  useEffect(() => {
    if (restSecs === null || restSecs <= 0) {
      if (restSecs === 0) setRestSecs(null);
      return;
    }
    const id = setTimeout(
      () => setRestSecs((s) => (s !== null && s > 0 ? s - 1 : null)),
      1000,
    );
    return () => clearTimeout(id);
  }, [restSecs]);

  const addSet = () => {
    const load = Number(loadInput) || 0;
    const reps = Number(repsInput) || config.targetReps;
    setAllSets((prev) => ({
      ...prev,
      [exIdx]: [...(prev[exIdx] ?? []), { reps, load }],
    }));
    setRestSecs(config.restSeconds);
  };

  const goTo = (i: number) => {
    if (i >= 0 && i < exercises.length) setExIdx(i);
  };

  const imgUrl = gifCache[currentName];

  const totalDoneSets = Object.values(allSets).reduce((a, sets) => a + sets.length, 0);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-background text-foreground">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/40 px-4 pt-[env(safe-area-inset-top)] pb-0">
        <button
          onClick={onBack}
          className="flex items-center gap-1 py-3.5 text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-5 w-5" />
          <span className="text-sm">{template.name}</span>
        </button>
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Timer className="h-4 w-4" />
          <span className="font-mono text-sm font-medium text-foreground">{formatTime(elapsed)}</span>
        </div>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto">
        {/* Progress dots */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 px-4 pt-4 pb-1">
          {exercises.map((_, i) => {
            const done = (allSets[i] ?? []).length;
            const tgt = (configs[exercises[i]] ?? DEFAULT_CONFIG).targetSets;
            const complete = done >= tgt;
            return (
              <button
                key={i}
                onClick={() => goTo(i)}
                className={`h-2 rounded-full transition-all ${
                  i === exIdx
                    ? "w-6 bg-accent"
                    : complete
                    ? "w-2 bg-accent/70"
                    : done > 0
                    ? "w-2 bg-accent/30"
                    : "w-2 bg-border"
                }`}
              />
            );
          })}
        </div>

        <p className="pb-2 text-center text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          {exIdx + 1} / {exercises.length}
        </p>

        {/* Exercise image */}
        <div
          className="mx-4 flex items-center justify-center overflow-hidden rounded-2xl bg-muted"
          style={{ height: 210 }}
        >
          {imgUrl ? (
            <img
              src={imgUrl}
              alt={currentName}
              className="h-full w-full object-contain"
              loading="lazy"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            <span className="text-5xl font-bold text-white/20">
              {currentName[0]?.toUpperCase()}
            </span>
          )}
        </div>

        {/* Exercise info */}
        <div className="px-5 pt-4">
          <h2 className="text-xl font-semibold leading-tight">{currentName}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Peso recomendado:{" "}
            <span className="font-medium text-foreground">
              {recommendedLoad > 0 ? `${recommendedLoad} kg` : "—"}
            </span>
          </p>
        </div>

        {/* Stat circles */}
        <div className="flex justify-center gap-4 px-4 pt-5 pb-1">
          <StatCircle value={config.targetReps} label="Repetições necessárias" />
          <StatCircle
            value={restSecs !== null ? formatTime(restSecs) : "—"}
            label="Descanso"
            accent={restSecs !== null && restSecs > 0}
          />
          <StatCircle
            value={`${doneSets.length}/${config.targetSets}`}
            label="Conjuntos feitos"
            accent={doneSets.length >= config.targetSets}
          />
        </div>

        {/* Set inputs */}
        <div className="flex items-center gap-2 px-4 pt-4">
          <input
            type="number"
            inputMode="decimal"
            value={loadInput}
            onChange={(e) => setLoadInput(e.target.value)}
            placeholder="Quilogramas"
            className="flex-1 rounded-xl border border-border bg-muted/20 px-3 py-3 text-center text-sm outline-none focus:border-accent"
          />
          <input
            type="number"
            inputMode="numeric"
            value={repsInput}
            onChange={(e) => setRepsInput(e.target.value)}
            placeholder="Repetições"
            className="flex-1 rounded-xl border border-border bg-muted/20 px-3 py-3 text-center text-sm outline-none focus:border-accent"
          />
          <button
            onClick={addSet}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground active:scale-95 transition-transform"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>

        {/* Session history */}
        {doneSets.length > 0 && (
          <div className="px-5 pt-5 pb-2">
            <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Histórico da sessão
            </p>
            <div className="space-y-2">
              {doneSets.map((s, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 rounded-lg border border-border/40 bg-card px-3 py-2 text-sm"
                >
                  <span className="w-14 text-[10px] uppercase tracking-wider text-muted-foreground">
                    Série {i + 1}
                  </span>
                  <span className="flex-1 font-medium">
                    {s.load > 0 ? `${s.load} kg` : "—"} × {s.reps} reps
                  </span>
                  <Check className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={2.5} />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="h-4" />
      </div>

      {/* Navigation */}
      <div className="flex items-center gap-3 border-t border-border/40 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button
          onClick={() => goTo(exIdx - 1)}
          disabled={exIdx === 0}
          className="flex-1 rounded-xl border border-border py-3 text-sm font-medium text-muted-foreground disabled:opacity-30 hover:text-foreground"
        >
          ← Anterior
        </button>
        <div className="shrink-0 text-center text-[10px] uppercase tracking-wider text-muted-foreground px-1">
          {totalDoneSets} séries
        </div>
        {exIdx < exercises.length - 1 ? (
          <button
            onClick={() => goTo(exIdx + 1)}
            className="flex-1 rounded-xl bg-accent py-3 text-sm font-semibold text-accent-foreground"
          >
            Próximo →
          </button>
        ) : (
          <button
            onClick={() => onFinish(allSets)}
            className="flex-1 rounded-xl bg-accent py-3 text-sm font-semibold text-accent-foreground"
          >
            Finalizar
          </button>
        )}
      </div>
    </div>
  );
}

// ─── main page ────────────────────────────────────────────────────────────────

function WorkoutPage() {
  const date = todayKey();
  const workouts = useStore((s) => s.workouts);
  const templates = useStore((s) => s.workoutTemplates);
  const targets = useStore((s) => s.targets);
  const addWorkout = useStore((s) => s.addWorkout);
  const removeWorkout = useStore((s) => s.removeWorkout);
  const addWorkoutTemplate = useStore((s) => s.addWorkoutTemplate);
  const removeWorkoutTemplate = useStore((s) => s.removeWorkoutTemplate);
  const updateWorkoutTemplate = useStore((s) => s.updateWorkoutTemplate);
  const duplicateWorkoutTemplate = useStore((s) => s.duplicateWorkoutTemplate);
  const cacheExerciseGif = useStore((s) => s.cacheExerciseGif);

  const [view, setView] = useState<PageView>("panel");
  const [activeTemplate, setActiveTemplate] = useState<string | null>(null);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [sessionStartMs, setSessionStartMs] = useState<number>(Date.now());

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
    setActiveTemplate(templateId);
    setSessionStartMs(Date.now());
    setView("session");
  };

  const handleFinishSession = (allSets: Record<number, SessionSet[]>) => {
    const tpl = templates.find((t) => t.id === activeTemplate);
    if (tpl) {
      tpl.exercises.forEach((name, i) => {
        const sets = allSets[i] ?? [];
        if (sets.length === 0) return;
        const avgReps = Math.round(sets.reduce((a, s) => a + s.reps, 0) / sets.length);
        const avgLoad =
          Math.round((sets.reduce((a, s) => a + s.load, 0) / sets.length) * 10) / 10;
        addWorkout({ date, exercise: name, sets: sets.length, reps: avgReps, load: avgLoad });
      });
    }
    setView("panel");
  };

  // ── session view (full-screen overlay) ──────────────────────────────────────
  if (view === "session") {
    const tpl = templates.find((t) => t.id === activeTemplate);
    if (!tpl) {
      setView("panel");
      return null;
    }
    return (
      <div className="fixed inset-0 z-50 bg-background">
        <ActiveSession
          template={tpl}
          sessionStartMs={sessionStartMs}
          onBack={() => setView("panel")}
          onFinish={handleFinishSession}
        />
      </div>
    );
  }

  // ── panel view ──────────────────────────────────────────────────────────────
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
                <div
                  key={i}
                  className={`h-8 w-2 rounded-full ${i < trainedDays ? "bg-accent" : "bg-muted"}`}
                />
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
              (w) => tpl.exercises.includes(w.exercise) && w.sets > 0,
            ).length;
            const progress =
              tpl.exercises.length > 0 ? doneToday / tpl.exercises.length : 0;
            return (
              <TemplateCard
                key={tpl.id}
                tpl={tpl}
                progress={progress}
                onStart={handleStartTemplate}
                onDelete={removeWorkoutTemplate}
                onEdit={(id) => setEditingTemplateId(id)}
                onDuplicate={duplicateWorkoutTemplate}
              />
            );
          })
        )}
      </Section>

      {/* Today's completed exercises */}
      {today.length > 0 && (
        <Section title="Hoje">
          <Card>
            <div className="space-y-2">
              {today.map((w) => (
                <div key={w.id} className="flex items-center gap-3 text-sm">
                  <ExerciseThumbnail name={w.exercise} size={36} />
                  <span className="flex-1 truncate">{w.exercise}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {w.sets}×{w.reps} · {w.load}kg
                  </span>
                  <button
                    onClick={() => removeWorkout(w.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            {tonnage > 0 && (
              <div className="mt-3 border-t border-border/40 pt-3">
                <p className="text-center text-xs text-muted-foreground">
                  Volume total:{" "}
                  <span className="font-medium text-foreground">{tonnage} kg</span>
                </p>
              </div>
            )}
          </Card>
        </Section>
      )}

      {/* Builder modal */}
      {(builderOpen || editingTemplateId !== null) && (
        <TemplateBuilder
          initialTemplate={editingTemplateId ? templates.find((t) => t.id === editingTemplateId) : undefined}
          onClose={() => { setBuilderOpen(false); setEditingTemplateId(null); }}
          onSave={(name, exercises, configs) => {
            if (editingTemplateId) {
              updateWorkoutTemplate(editingTemplateId, { name, exercises, configs });
            } else {
              addWorkoutTemplate(name, exercises, configs);
            }
            setBuilderOpen(false);
            setEditingTemplateId(null);
          }}
        />
      )}
    </AppShell>
  );
}

// ─── template builder ──────────────────────────────────────────────────────────

function TemplateBuilder({
  onClose,
  onSave,
  initialTemplate,
}: {
  onClose: () => void;
  onSave: (
    name: string,
    exercises: string[],
    configs: Record<string, ExerciseConfig>,
  ) => void;
  initialTemplate?: WorkoutTemplate;
}) {
  const cacheExerciseGif = useStore((s) => s.cacheExerciseGif);
  const [name, setName] = useState(initialTemplate?.name ?? "");
  const [selected, setSelected] = useState<SelectedEx[]>(() => {
    if (!initialTemplate) return [];
    return initialTemplate.exercises.map((exName) => {
      const cfg = initialTemplate.configs?.[exName] ?? DEFAULT_CONFIG;
      return { name: exName, targetSets: cfg.targetSets, targetReps: cfg.targetReps, restSeconds: cfg.restSeconds };
    });
  });
  const [libraryOpen, setLibraryOpen] = useState(false);

  const updateConfig = (exName: string, patch: Partial<Omit<SelectedEx, "name">>) =>
    setSelected((prev) =>
      prev.map((e) => (e.name === exName ? { ...e, ...patch } : e)),
    );

  const removeExercise = (exName: string) =>
    setSelected((prev) => prev.filter((e) => e.name !== exName));

  const handleSave = () => {
    if (!name.trim() || selected.length === 0) return;
    const exercises = selected.map((e) => e.name);
    const configs: Record<string, ExerciseConfig> = {};
    selected.forEach(({ name: n, targetSets, targetReps, restSeconds }) => {
      configs[n] = { targetSets, targetReps, restSeconds };
    });
    onSave(name.trim(), exercises, configs);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-border bg-background">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              {initialTemplate ? "Editar ficha" : "Nova ficha"}
            </p>
            <h3 className="text-base font-medium">{initialTemplate ? initialTemplate.name : "Criar treino"}</h3>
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
              <div className="space-y-3">
                {selected.map((ex) => (
                  <div key={ex.name} className="rounded-xl border border-border/60 bg-card p-3">
                    <div className="flex items-center gap-3 mb-3">
                      <ExerciseThumbnail name={ex.name} size={44} />
                      <p className="flex-1 text-sm font-medium truncate">{ex.name}</p>
                      <button
                        onClick={() => removeExercise(ex.name)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { key: "targetSets", label: "Séries" },
                          { key: "targetReps", label: "Reps" },
                          { key: "restSeconds", label: "Desc (s)" },
                        ] as const
                      ).map(({ key, label }) => (
                        <div key={key}>
                          <p className="mb-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                            {label}
                          </p>
                          <input
                            type="number"
                            value={ex[key]}
                            onChange={(e) =>
                              updateConfig(ex.name, {
                                [key]: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="w-full rounded-lg border border-border bg-transparent px-2 py-1.5 text-center text-sm outline-none focus:border-accent"
                          />
                        </div>
                      ))}
                    </div>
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
            {initialTemplate ? "Salvar alterações" : "Salvar ficha"}
          </button>
        </div>
      </div>

      {libraryOpen && (
        <ExerciseLibrary
          onClose={() => setLibraryOpen(false)}
          onAdd={(exercises, nameMap) => {
            exercises.forEach((ex) => {
              const translatedName = nameMap[ex.name] ?? translateExerciseName(ex.name);
              const imgUrl = ex.images[0] ? getExerciseImages(ex)[0] : undefined;
              if (imgUrl) cacheExerciseGif(translatedName, imgUrl);
            });
            setSelected((prev) => {
              const existing = new Set(prev.map((e) => e.name));
              const toAdd = exercises
                .map((e) => ({ translated: nameMap[e.name] ?? translateExerciseName(e.name) }))
                .filter(({ translated }) => !existing.has(translated))
                .map(({ translated }) => ({
                  name: translated,
                  targetSets: 3,
                  targetReps: 12,
                  restSeconds: 90,
                }));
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

function ExerciseLibrary({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (exercises: FreeExercise[], nameMap: Record<string, string>) => void;
}) {
  const persistedNames = useStore((s) => s.exerciseNameCache);
  const cacheExerciseNames = useStore((s) => s.cacheExerciseNames);

  const [view, setView] = useState<"groups" | "exercises">("groups");
  const [activeBodyPart, setActiveBodyPart] = useState<string | null>(null);
  const [loadedExercises, setLoadedExercises] = useState<FreeExercise[]>([]);
  const [loading, setLoading] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [selected, setSelected] = useState<Map<string, FreeExercise>>(new Map());
  const [query, setQuery] = useState("");
  const [sessionNameMap, setSessionNameMap] = useState<Record<string, string>>({});

  const nameMap = useMemo(
    () => ({ ...persistedNames, ...sessionNameMap }),
    [persistedNames, sessionNameMap],
  );

  const activeBp = BODY_PARTS.find((bp) => bp.id === activeBodyPart);
  const activeLabel = activeBp?.label ?? "";
  const activeColor = activeBp?.color ?? "var(--muted)";

  const handleSelectGroup = async (bodyPartId: string) => {
    setActiveBodyPart(bodyPartId);
    setQuery("");
    setView("exercises");
    setLoading(true);

    const exercises = await getExercisesByBodyPart(bodyPartId);
    setLoadedExercises(exercises);
    setLoading(false);

    const uncached = exercises.map((e) => e.name).filter((n) => !persistedNames[n]);
    if (uncached.length > 0) {
      setTranslating(true);
      try {
        const map = await translateExerciseNames(uncached);
        setSessionNameMap((prev) => ({ ...prev, ...map }));
        cacheExerciseNames(map);
      } catch (err) {
        console.error("[Groq translation failed]", err);
      } finally {
        setTranslating(false);
      }
    }
  };

  const toggleExercise = (ex: FreeExercise) =>
    setSelected((prev) => {
      const next = new Map(prev);
      next.has(ex.id) ? next.delete(ex.id) : next.set(ex.id, ex);
      return next;
    });

  const listExercises = useMemo(() => {
    if (!query.trim()) return loadedExercises;
    const q = query.toLowerCase();
    return loadedExercises.filter((e) => {
      const ptName = nameMap[e.name] ?? translateExerciseName(e.name);
      return e.name.toLowerCase().includes(q) || ptName.toLowerCase().includes(q);
    });
  }, [loadedExercises, query, nameMap]);

  const groups = BODY_PARTS.map((bp) => ({
    id: bp.id,
    name: bp.label,
    color: bp.color,
    count: Array.from(selected.values()).filter((e) => getBodyPartForExercise(e) === bp.id).length,
  }));

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-border bg-background">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            {view === "exercises" && (
              <button
                onClick={() => setView("groups")}
                className="text-muted-foreground hover:text-foreground"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                Biblioteca
              </p>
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

        {(selected.size > 0 || translating) && (
          <div className="flex items-center justify-between border-b border-border px-5 py-2">
            {selected.size > 0 && (
              <span className="text-xs font-medium text-accent">Selecionado: {selected.size}</span>
            )}
            {translating && (
              <span className="ml-auto flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" /> Traduzindo nomes…
              </span>
            )}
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
                      Exercicios
                    </p>
                    {group.count > 0 && (
                      <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5">
                        <Check className="h-2.5 w-2.5 text-accent-foreground" />
                        <span className="text-[10px] font-medium text-accent-foreground">
                          {group.count}
                        </span>
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin text-accent" />
              <p className="text-sm">Carregando exercicios...</p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {listExercises.map((ex) => {
                const isSelected = selected.has(ex.id);
                const imgUrl = ex.images[0] ? getExerciseImages(ex)[0] : null;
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
                      {imgUrl ? (
                        <img
                          src={imgUrl}
                          alt={ex.name}
                          className="h-full w-full object-cover"
                          loading="lazy"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <span className="text-base font-bold text-white/40 capitalize">
                          {activeLabel[0] ?? "?"}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium leading-snug capitalize">
                        {nameMap[ex.name] ?? translateExerciseName(ex.name)}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground truncate capitalize">
                        {ex.primaryMuscles.join(" · ")}
                      </p>
                      {ex.equipment && (
                        <p className="mt-0.5 text-[10px] text-muted-foreground/60 capitalize">
                          {ex.equipment}
                        </p>
                      )}
                    </div>
                    <div
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                        isSelected ? "border-accent bg-accent" : "border-border/60"
                      }`}
                    >
                      {isSelected && (
                        <Check
                          className="h-3.5 w-3.5 text-accent-foreground"
                          strokeWidth={2.5}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
              {listExercises.length === 0 && (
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
            onClick={() => onAdd(Array.from(selected.values()), nameMap)}
            disabled={selected.size === 0 || translating}
            className="flex-1 rounded-xl bg-accent py-3 text-xs font-medium uppercase tracking-wider text-accent-foreground disabled:opacity-30 flex items-center justify-center gap-2"
          >
            {translating ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" />
                Traduzindo…
              </>
            ) : (
              `Adicionar${selected.size > 0 ? ` (${selected.size})` : ""}`
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
