import { createFileRoute } from "@tanstack/react-router";
import { Plus, X, BookOpen, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { AppShell, Card, Section } from "@/components/AppShell";
import { useStore, todayKey } from "@/lib/store";
import { exerciseLibrary } from "@/lib/exercises";

export const Route = createFileRoute("/workout")({
  head: () => ({ meta: [{ title: "Treinos — Nordic" }] }),
  component: WorkoutPage,
});

function WorkoutPage() {
  const date = todayKey();
  const workouts = useStore((s) => s.workouts);
  const targets = useStore((s) => s.targets);
  const addWorkout = useStore((s) => s.addWorkout);
  const removeWorkout = useStore((s) => s.removeWorkout);

  const [form, setForm] = useState({ exercise: "", sets: "", reps: "", load: "" });
  const [libraryOpen, setLibraryOpen] = useState(false);

  const today = workouts.filter((w) => w.date === date);
  const tonnage = today.reduce((acc, w) => acc + w.sets * w.reps * w.load, 0);

  const weekStart = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - d.getDay());
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);
  const trainedDays = new Set(
    workouts
      .filter((w) => new Date(w.date).getTime() >= weekStart)
      .map((w) => w.date),
  ).size;

  return (
    <AppShell title="Treinos">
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

      <Section
        title={`Hoje · Volume ${tonnage}kg`}
        action={
          <button
            onClick={() => setLibraryOpen(true)}
            className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-muted-foreground hover:text-foreground"
          >
            <BookOpen className="h-3.5 w-3.5" /> Biblioteca
          </button>
        }
      >
        {today.map((w) => (
          <Card key={w.id} className="flex items-center justify-between">
            <div>
              <p className="text-sm">{w.exercise}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {w.sets} × {w.reps} · {w.load}kg · {w.sets * w.reps * w.load}kg
              </p>
            </div>
            <button
              onClick={() => removeWorkout(w.id)}
              className="text-muted-foreground hover:text-destructive"
            >
              <X className="h-4 w-4" />
            </button>
          </Card>
        ))}
        <Card>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!form.exercise.trim()) return;
              addWorkout({
                date,
                exercise: form.exercise.trim(),
                sets: Number(form.sets) || 0,
                reps: Number(form.reps) || 0,
                load: Number(form.load) || 0,
              });
              setForm({ exercise: "", sets: "", reps: "", load: "" });
            }}
            className="space-y-3"
          >
            <input
              value={form.exercise}
              onChange={(e) => setForm({ ...form, exercise: e.target.value })}
              placeholder="Exercício"
              className="w-full border-b border-border bg-transparent py-1 text-sm outline-none focus:border-accent"
            />
            <div className="grid grid-cols-3 gap-2">
              {(["sets", "reps", "load"] as const).map((k) => (
                <input
                  key={k}
                  type="number"
                  value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                  placeholder={k === "sets" ? "Séries" : k === "reps" ? "Reps" : "Carga"}
                  className="border-b border-border bg-transparent py-1 text-center text-sm outline-none focus:border-accent"
                />
              ))}
            </div>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-border py-2 text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5" /> Registrar série
            </button>
          </form>
        </Card>
      </Section>

      {libraryOpen && (
        <ExerciseLibrary
          onClose={() => setLibraryOpen(false)}
          onPick={(name) => {
            setForm((f) => ({ ...f, exercise: name }));
            setLibraryOpen(false);
          }}
        />
      )}
    </AppShell>
  );
}

function ExerciseLibrary({ onClose, onPick }: { onClose: () => void; onPick: (n: string) => void }) {
  const [group, setGroup] = useState(exerciseLibrary[0].id);
  const [query, setQuery] = useState("");

  const active = exerciseLibrary.find((g) => g.id === group)!;
  const filtered = active.exercises.filter((e) =>
    e.name.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-border bg-background">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Biblioteca
            </p>
            <h3 className="text-base font-medium">Exercícios</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto border-b border-border px-5 py-3">
          {exerciseLibrary.map((g) => (
            <button
              key={g.id}
              onClick={() => setGroup(g.id)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] uppercase tracking-wider ${
                group === g.id
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-border text-muted-foreground"
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 border-b border-border px-5 py-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar exercício"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {filtered.map((ex) => (
            <button
              key={ex.id}
              onClick={() => onPick(ex.name)}
              className="w-full overflow-hidden rounded-xl border border-border/60 bg-card text-left transition-colors hover:border-accent"
            >
              <div className="flex aspect-video items-center justify-center bg-muted">
                {ex.gifUrl ? (
                  <img src={ex.gifUrl} alt={ex.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    GIF demonstrativo
                  </span>
                )}
              </div>
              <div className="p-4">
                <p className="text-sm font-medium">{ex.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {ex.muscles.join(" · ")}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}