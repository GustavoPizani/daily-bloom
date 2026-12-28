import { createFileRoute } from "@tanstack/react-router";
import { Plus, X, Search, Loader2, ChevronLeft, Check, Trash2, Timer, Pencil, Copy, Trophy, ChevronDown, TrendingUp, TrendingDown, GripVertical, ArrowUp, ArrowDown, ArrowLeftRight } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { AppShell, Card, Section } from "@/components/AppShell";
import { useStore, todayKey, type WorkoutTemplate, type ExerciseConfig, type ExerciseMeta, type ProgressionPolicy } from "@/lib/store";
import { resolveMetaForNames } from "@/lib/freeExerciseDb";
import { salvarTreino, lerTreinoBruto, restaurarTreino, apagarTreino } from "@/lib/treinoEmAndamento";
import {
  sessaoDeFicha,
  abrirExercicio,
  ativos,
  progresso,
  progressoTotal,
  seriesDo,
  seriesFaltando,
  vizinho,
  reordenar,
  mover,
  remover,
  trocar,
  adicionar,
  resumoFinal,
  paraFicha,
  itemPorId,
  type Sessao,
  type ItemSessao,
  type ResultadoEdicao,
  camposIniciais,
} from "@/lib/treinoSessao";
import {
  BODY_GROUPS,
  displayName,
  equipmentLabel,
  loadCatalog,
  loadArt,
  loadDetails,
  metaFromCatalog,
  resolveCatalogMeta,
  searchCatalog,
  type CatalogExercise,
  type ExerciseDetails,
} from "@/lib/catalog";
import { nextPrescription, previousBest } from "@/lib/gym/progression";
import { estimate1RM } from "@/lib/gym/onerm";
import { warmupSets } from "@/lib/gym/warmup";
import { barbellPlates, isBarbell, DEFAULT_BAR_KG } from "@/lib/gym/plates";
import { isCompound, levelsOf, muscleLoad } from "@/lib/gym/muscles";
import { BodyMap, BodyMapLegend } from "@/components/game/BodyMap";
import { XpChip } from "@/components/game/Quests";
import { XP, weekStartOf, volumeOf } from "@/lib/game/engine";
import { WatchSync } from "@/components/WatchSync";
import { KCAL_SOURCE_LABEL } from "@/lib/health";
import { PRESETS, PRESET_SWAPS, buildPreset } from "@/lib/presets";
import { iniciarAvisoDescanso, cancelarAvisoDescanso } from "@/lib/avisoDescanso";
import { supabase } from "@/lib/supabaseClient";
import { estadoAvisos } from "@/lib/push";

// Avisos com app fechado: só quando o aparelho já deu permissão. Sem rede ou sem função, nada acontece na tela.
function avisarFimDescanso(segundos: number) {
  if (estadoAvisos() !== "granted") return;
  void iniciarAvisoDescanso(supabase, segundos);
}

function cancelarAvisoDescansoAtual(): Promise<unknown> {
  if (estadoAvisos() !== "granted") return Promise.resolve(false);
  return cancelarAvisoDescanso(supabase);
}
import { estimateWorkoutMinutes } from "@/lib/gym/duration";
import {
  INTENSITY,
  estimateEnergy,
  latestBodyWeight,
  type EnergyEstimate,
  type Intensity,
} from "@/lib/gym/energy";

export const Route = createFileRoute("/workout")({
  head: () => ({ meta: [{ title: "Treinos — Reset" }] }),
  component: WorkoutPage,
});

// ─── types ────────────────────────────────────────────────────────────────────

type SessionSet = { reps: number; load: number };
type SelectedEx = {
  name: string;
  targetSets: number;
  targetReps: number;
  restSeconds: number;
  repMin?: number;
  progression?: ProgressionPolicy;
};

const POLICY_LABEL: Record<ProgressionPolicy, string> = {
  double: "Dupla (faixa de reps)",
  linear: "Linear (+carga)",
  off: "Desligada",
};
type PageView = "panel" | "preview" | "session";

const DEFAULT_CONFIG: ExerciseConfig = { targetSets: 3, targetReps: 12, restSeconds: 90 };

function formatTime(secs: number) {
  const m = Math.floor(secs / 60).toString().padStart(2, "0");
  const s = (secs % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

/** Background that matches the image's own, so no light band shows beside a narrow frame. */
const ART_BG = "#eaebf0"; // measured edge colour of the generated exercise art (public/exercise-art)
const frameBg = (images: string[]) =>
  images[0]?.includes("/exercise-art/") ? ART_BG : "#ffffff";

/**
 * Plays the frames of a movement as a flipbook, ping-pong (1→2→3→4→3→2→1…).
 *
 * Frames are stacked in order and every frame up to the current one stays fully opaque, so a
 * frame only ever fades in over (or out from) a solid frame beneath it — no dip to the
 * background mid-transition. It holds a little longer at the start and end positions.
 */
function ExerciseFrames({ images, alt, className = "" }: { images: string[]; alt: string; className?: string }) {
  const [i, setI] = useState(0);
  const n = images.length;
  const step = n > 2 ? 260 : 650; // ms per frame
  const fade = n > 2 ? 200 : 380; // ms crossfade
  const hold = n > 2 ? 450 : 250; // extra pause at both ends

  useEffect(() => {
    setI(0);
    if (n < 2) return;
    let k = 0;
    let dir = 1;
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (k + dir < 0 || k + dir >= n) dir = -dir;
      k += dir;
      setI(k);
      const atEnd = k === 0 || k === n - 1;
      t = setTimeout(tick, step + (atEnd ? hold : 0));
    };
    t = setTimeout(tick, step + hold);
    return () => clearTimeout(t);
  }, [images, n, step, hold]);

  if (n === 0) return null;
  return (
    <div className={`relative ${className}`}>
      {images.map((src, k) => (
        <img
          key={src + k}
          src={src}
          alt={alt}
          loading="eager"
          className="absolute inset-0 h-full w-full object-contain"
          style={{ opacity: k <= i ? 1 : 0, transition: `opacity ${fade}ms ease-in-out` }}
        />
      ))}
    </div>
  );
}

function useExerciseImages(name: string): string[] {
  const meta = useStore((s) => s.exerciseMeta?.[name]);
  const gif = useStore((s) => s.exerciseGifCache[name]);
  const [art, setArt] = useState<string[] | null>(null);
  useEffect(() => {
    if (!meta?.catalogId) return;
    let alive = true;
    loadArt().then((a) => alive && setArt(a[meta.catalogId!] ?? null));
    return () => {
      alive = false;
    };
  }, [meta?.catalogId]);
  return useMemo(
    () => (art?.length ? art : meta?.images?.length ? meta.images : gif ? [gif] : []),
    [art, meta, gif],
  );
}

/** Fills in exercise metadata (muscles, photos, equipment) for names that don't have it yet. */
function useResolveMeta(names: string[]) {
  const metaMap = useStore((s) => s.exerciseMeta ?? {});
  const nameCache = useStore((s) => s.exerciseNameCache);
  const cacheExerciseMeta = useStore((s) => s.cacheExerciseMeta);
  const key = names.filter((n) => !metaMap[n]).sort().join("|");
  useEffect(() => {
    if (!key) return;
    let alive = true;
    (async () => {
      const names = key.split("|");
      // the openGym catalogue first, then the old free-exercise-db names
      const found = await resolveCatalogMeta(names);
      const rest = names.filter((n) => !found[n]);
      if (rest.length) Object.assign(found, await resolveMetaForNames(rest, nameCache));
      if (alive && Object.keys(found).length) cacheExerciseMeta(found);
    })().catch(() => {});
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

function ExerciseThumbnail({ name, size = 56 }: { name: string; size?: number }) {
  const images = useExerciseImages(name);
  const imgUrl = images[0];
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

// ─── template preview (list before starting) ──────────────────────────────────

function TemplatePreview({
  tpl,
  onBack,
  onStart,
  onEdit,
}: {
  tpl: WorkoutTemplate;
  onBack: () => void;
  onStart: () => void;
  onEdit: () => void;
}) {
  const workouts = useStore((s) => s.workouts);
  const date = todayKey();
  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-border/40 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button onClick={onBack} aria-label="Voltar" className="rounded-full p-2 hover:bg-white/5">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg font-bold uppercase tracking-wide">{tpl.name}</p>
          <p className="text-[11px] text-muted-foreground">
            {tpl.exercises.length} exercícios · ⏱ ~{estimateWorkoutMinutes(tpl.exercises, tpl.configs, DEFAULT_CONFIG)} min
          </p>
        </div>
        <button onClick={onEdit} aria-label="Editar ficha" className="rounded-full p-2 hover:bg-white/5">
          <Pencil className="h-4 w-4" />
        </button>
      </header>

      <ol className="flex-1 space-y-1 overflow-y-auto px-4 py-3">
        {tpl.exercises.map((name, i) => {
          const cfg = tpl.configs?.[name] ?? DEFAULT_CONFIG;
          const rx = nextPrescription(workouts, name, cfg);
          const done = workouts.some((w) => w.date === date && w.exercise === name && w.sets > 0);
          return (
            <li key={name + i} className="flex items-center gap-3 rounded-xl px-1 py-2">
              <ExerciseThumbnail name={name} size={64} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium leading-snug">{name}</p>
                <p className="mt-0.5 text-xs text-accent">
                  {cfg.targetSets}×{cfg.targetReps}
                  <span className="text-muted-foreground">
                    {" "}
                    · {cfg.restSeconds}s descanso{rx.load > 0 ? ` · ${rx.load} kg` : ""}
                  </span>
                </p>
              </div>
              {done && <Check className="h-4 w-4 shrink-0 text-xp" />}
            </li>
          );
        })}
      </ol>

      <div className="border-t border-border/40 p-4">
        <button
          onClick={onStart}
          className="glow-accent w-full rounded-xl bg-accent py-3.5 font-display text-lg font-bold uppercase tracking-wider text-accent-foreground"
        >
          Começar treino
        </button>
      </div>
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
              {tpl.exercises.length > 0 &&
                ` · ⏱ ~${estimateWorkoutMinutes(tpl.exercises, tpl.configs, DEFAULT_CONFIG)} min`}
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

// ─── treino em andamento: lista, exercício, edição ────────────────────────────

// Altura fixa de cada linha na edição (o arrastar depende dela).
const ALTURA_LINHA = 116;

type Botao = { rotulo: string; onClick: () => void; principal?: boolean; perigo?: boolean };
type DialogoSpec = { titulo: string; texto?: string; botoes: Botao[] };

function Dialogo({ spec, onFechar }: { spec: DialogoSpec; onFechar: () => void }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-6 backdrop-blur-sm" onClick={onFechar}>
      <div className="w-full max-w-sm rounded-2xl border border-border bg-background p-5" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-display text-lg font-bold">{spec.titulo}</h3>
        {spec.texto && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{spec.texto}</p>}
        <div className="mt-5 flex flex-col gap-2">
          {spec.botoes.map((b, i) => (
            <button
              key={i}
              onClick={b.onClick}
              className={`min-h-11 rounded-xl py-3 text-sm font-semibold ${
                b.principal
                  ? "bg-accent text-accent-foreground"
                  : b.perigo
                  ? "border border-destructive text-destructive"
                  : "border border-border text-foreground"
              }`}
            >
              {b.rotulo}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// Tela de um exercício (a antiga tela de treino), com seta de volta para a lista.
function TelaExercicio({
  sessao,
  item,
  elapsed,
  agora,
  setSessao,
  onLista,
  onAgendarAviso,
}: {
  sessao: Sessao;
  item: ItemSessao;
  elapsed: number;
  agora: number;
  setSessao: (fn: (s: Sessao) => Sessao) => void;
  onLista: () => void;
  onAgendarAviso: (segundos: number) => void;
}) {
  const workouts = useStore((s) => s.workouts);
  const metaMap = useStore((s) => s.exerciseMeta ?? {});

  const [showWarmup, setShowWarmup] = useState(false);
  const [loadInput, setLoadInput] = useState("");
  const [repsInput, setRepsInput] = useState("");

  const currentName = item.nome;
  const config = item.config as ExerciseConfig;
  const doneSets: SessionSet[] = seriesDo(sessao, item.id);
  const restEndsAt = sessao.restEndsAt;
  const descansoAcabou = restEndsAt !== null && agora >= restEndsAt;
  const restSecs = restEndsAt === null ? null : Math.max(0, Math.ceil((restEndsAt - agora) / 1000));
  const lista = ativos(sessao);
  const posicao = lista.findIndex((i) => i.id === item.id);

  const meta: ExerciseMeta | undefined = metaMap[currentName];
  const images = useExerciseImages(currentName);

  // Earlier sessions only — today's in-progress sets must not move the target mid-workout.
  const history = useMemo(() => workouts.filter((w) => w.date < todayKey()), [workouts]);
  const prescription = useMemo(() => nextPrescription(history, currentName, config), [history, currentName, config]);
  const best = useMemo(() => previousBest(workouts, currentName), [workouts, currentName]);
  const bestE1rm = best ? (estimate1RM(best.load, best.reps) ?? best.load) : 0;
  const recommendedLoad = prescription.load;

  const barbell = isBarbell(meta?.equipment);
  const warmups = useMemo(
    () => warmupSets(prescription.load, { bar: barbell ? DEFAULT_BAR_KG : 0, compound: isCompound(meta) }),
    [prescription.load, barbell, meta],
  );

  // Ao abrir o exercício, os campos mostram a última série feita nele (ou a meta, se não há série).
  const prescriptionRef = useRef(prescription);
  useEffect(() => {
    prescriptionRef.current = prescription;
  });
  useEffect(() => {
    const p = prescriptionRef.current;
    const campos = camposIniciais(doneSets, { load: p.load, reps: p.reps });
    setLoadInput(campos.carga);
    setRepsInput(campos.reps);
    setShowWarmup(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  const plates = barbell ? barbellPlates(Number(loadInput) || 0) : null;

  // "How to" steps from the catalogue (loaded on demand)
  const [howTo, setHowTo] = useState<ExerciseDetails | null>(null);
  const [showHowTo, setShowHowTo] = useState(false);
  useEffect(() => {
    setHowTo(null);
    setShowHowTo(false);
    if (!meta?.catalogId) return;
    let alive = true;
    loadDetails(meta.catalogId).then((d) => alive && setHowTo(d)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [meta?.catalogId]);

  const addSet = () => {
    const load = Number(loadInput) || 0;
    const reps = Number(repsInput) || prescription.reps;
    const agoraSerie = Date.now();
    setSessao((s) => ({
      ...s,
      feitas: { ...s.feitas, [item.id]: [...seriesDo(s, item.id), { reps, load }] },
      restEndsAt: config.restSeconds > 0 ? agoraSerie + config.restSeconds * 1000 : null,
    }));
    if (config.restSeconds > 0) onAgendarAviso(config.restSeconds);
  };

  const irPara = (id: string | null) => {
    if (!id) return;
    setSessao((s) => abrirExercicio(s, id));
  };

  const totalDoneSets = Object.values(sessao.feitas).reduce((a, sets) => a + sets.length, 0);
  const sessionXp = totalDoneSets * XP.set + (totalDoneSets > 0 ? XP.workoutDay : 0);
  const anterior = vizinho(sessao, item.id, -1);
  const proximo = vizinho(sessao, item.id, 1);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-background text-foreground">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/40 px-4 pt-[env(safe-area-inset-top)] pb-0">
        <button onClick={onLista} className="flex min-h-11 items-center gap-1 py-3.5 text-muted-foreground hover:text-foreground">
          <ChevronLeft className="h-5 w-5" />
          <span className="text-sm">Lista</span>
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
          {lista.map((ex, i) => {
            const p = progresso(sessao, ex);
            return (
              <button
                key={ex.id}
                onClick={() => irPara(ex.id)}
                className={`h-2 rounded-full transition-all ${
                  ex.id === item.id ? "w-6 bg-accent" : p.feitas >= p.alvo ? "w-2 bg-accent/70" : p.feitas > 0 ? "w-2 bg-accent/30" : "w-2 bg-border"
                }`}
                aria-label={`Exercício ${i + 1}`}
              />
            );
          })}
        </div>

        <p className="pb-2 text-center text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          {posicao + 1} / {lista.length}
        </p>

        {/* Exercise image */}
        <div className="mx-4 flex items-center justify-center overflow-hidden rounded-2xl" style={{ height: 210, background: frameBg(images) }}>
          {images.length > 0 ? (
            <ExerciseFrames images={images} alt={currentName} className="h-full w-full" />
          ) : (
            <span className="text-5xl font-bold text-black/20">{currentName[0]?.toUpperCase()}</span>
          )}
        </div>

        {/* Exercise info */}
        <div className="px-5 pt-4">
          <h2 className="font-display text-2xl font-bold leading-tight">{currentName}</h2>
          <div className="mt-2 flex items-center gap-2">
            {prescription.kind === "up" && (
              <span className="badge-skew bg-accent px-2 py-0.5 text-[10px] font-bold uppercase text-accent-foreground">
                <span className="flex items-center gap-1"><TrendingUp className="h-3 w-3" /> Sobe a carga</span>
              </span>
            )}
            {prescription.kind === "deload" && (
              <span className="badge-skew bg-destructive px-2 py-0.5 text-[10px] font-bold uppercase text-destructive-foreground">
                <span className="flex items-center gap-1"><TrendingDown className="h-3 w-3" /> Deload</span>
              </span>
            )}
            <p className="text-sm text-muted-foreground">
              Meta:{" "}
              <span className="font-medium text-foreground">
                {recommendedLoad > 0 ? `${recommendedLoad} kg` : "—"} × {prescription.reps} reps
              </span>
            </p>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{prescription.why}</p>
          {bestE1rm > 0 && (
            <p className="mt-1 text-[11px] text-muted-foreground">
              Recorde: {best!.load} kg × {best!.reps} · 1RM estimado {bestE1rm} kg
            </p>
          )}
        </div>

        {/* How to */}
        {howTo && howTo.i.length > 0 && (
          <div className="mx-4 mt-3 rounded-xl border border-border/50 bg-card/60">
            <button
              onClick={() => setShowHowTo((v) => !v)}
              className="flex min-h-11 w-full items-center justify-between px-3 py-2 text-[11px] uppercase tracking-wider text-muted-foreground"
            >
              Como fazer
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showHowTo ? "rotate-180" : ""}`} />
            </button>
            {showHowTo && (
              <div className="px-3 pb-3">
                {howTo.d && <p className="mb-2 text-xs italic text-muted-foreground">{howTo.d}</p>}
                <ol className="list-decimal space-y-1 pl-4 text-sm leading-relaxed">
                  {howTo.i.map((step, k) => (
                    <li key={k}>{step}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}

        {/* Warm-up + plates */}
        {(warmups.length > 0 || (plates && plates.plates.length > 0)) && (
          <div className="mx-4 mt-3 space-y-2">
            {warmups.length > 0 && (
              <div className="rounded-xl border border-border/50 bg-card/60">
                <button
                  onClick={() => setShowWarmup((v) => !v)}
                  className="flex min-h-11 w-full items-center justify-between px-3 py-2 text-[11px] uppercase tracking-wider text-muted-foreground"
                >
                  Aquecimento sugerido ({warmups.length})
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showWarmup ? "rotate-180" : ""}`} />
                </button>
                {showWarmup && (
                  <div className="space-y-1 px-3 pb-3">
                    {warmups.map((w, i) => (
                      <div key={i} className="flex items-center justify-between text-sm">
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{w.label}</span>
                        <span>
                          {w.load} kg × {w.reps}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {plates && plates.plates.length > 0 && (
              <div className="rounded-xl border border-border/50 bg-card/60 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Anilhas por lado (barra {DEFAULT_BAR_KG} kg)
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  {plates.plates.map((p, i) => (
                    <span
                      key={i}
                      className="font-display rounded-sm bg-accent/15 px-1.5 py-0.5 text-xs font-bold text-accent"
                      style={{ minWidth: 18 + p, textAlign: "center" }}
                    >
                      {p}
                    </span>
                  ))}
                  {plates.missing > 0 && <span className="text-[10px] text-destructive">faltam {plates.missing} kg</span>}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Stat circles */}
        <div className="flex justify-center gap-4 px-4 pt-5 pb-1">
          <StatCircle
            value={prescription.repsMin === prescription.repsMax ? prescription.repsMax : `${prescription.repsMin}–${prescription.repsMax}`}
            label="Faixa de reps"
          />
          <StatCircle
            value={descansoAcabou ? "Pronto" : restSecs !== null ? formatTime(restSecs) : "—"}
            label="Descanso"
            accent={descansoAcabou || (restSecs !== null && restSecs > 0)}
          />
          <StatCircle value={`${doneSets.length}/${config.targetSets}`} label="Conjuntos feitos" accent={doneSets.length >= config.targetSets} />
        </div>

        {/* Set inputs */}
        <div className="flex items-center gap-2 px-4 pt-4">
          <input
            type="number"
            inputMode="decimal"
            value={loadInput}
            onChange={(e) => setLoadInput(e.target.value)}
            placeholder="Quilogramas"
            className="min-w-0 w-0 flex-1 rounded-xl border border-border bg-muted/20 px-3 py-3 text-center text-sm outline-none focus:border-accent"
          />
          <input
            type="number"
            inputMode="numeric"
            value={repsInput}
            onChange={(e) => setRepsInput(e.target.value)}
            placeholder="Repetições"
            className="min-w-0 w-0 flex-1 rounded-xl border border-border bg-muted/20 px-3 py-3 text-center text-sm outline-none focus:border-accent"
          />
          <button
            onClick={addSet}
            aria-label="Registrar série"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground active:scale-95 transition-transform"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>

        {/* Session history */}
        {doneSets.length > 0 && (
          <div className="px-5 pt-5 pb-2">
            <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Histórico da sessão</p>
            <div className="space-y-2">
              {doneSets.map((s, i) => {
                const e1rm = estimate1RM(s.load, s.reps);
                const pr = e1rm !== null && e1rm > bestE1rm && s.load > 0;
                return (
                  <div
                    key={i}
                    className={`flex items-center gap-3 rounded-lg border bg-card px-3 py-2 text-sm ${pr ? "border-accent/60 glow-accent" : "border-border/40"}`}
                  >
                    <span className="w-14 text-[10px] uppercase tracking-wider text-muted-foreground">Série {i + 1}</span>
                    <span className="flex-1 font-medium">
                      {s.load > 0 ? `${s.load} kg` : "—"} × {s.reps} reps
                      {e1rm !== null && <span className="ml-2 text-[10px] text-muted-foreground">1RM ~{e1rm}</span>}
                    </span>
                    {pr ? (
                      <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-accent">
                        <Trophy className="h-3.5 w-3.5" /> PR
                      </span>
                    ) : (
                      <Check className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={2.5} />
                    )}
                    <XpChip xp={XP.set} done />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="h-4" />
      </div>

      {/* Navigation */}
      <div className="flex items-center gap-3 border-t border-border/40 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button
          onClick={() => irPara(anterior)}
          disabled={!anterior}
          className="min-h-11 flex-1 rounded-xl border border-border py-3 text-sm font-medium text-muted-foreground disabled:opacity-30 hover:text-foreground"
        >
          ← Anterior
        </button>
        <div className="shrink-0 px-1 text-center text-[10px] uppercase tracking-wider text-muted-foreground">
          {totalDoneSets} séries
          <p className="font-display text-sm font-bold normal-case text-xp">+{sessionXp} XP</p>
        </div>
        {proximo ? (
          <button onClick={() => irPara(proximo)} className="min-h-11 flex-1 rounded-xl bg-accent py-3 text-sm font-semibold text-accent-foreground">
            Próximo →
          </button>
        ) : (
          <button onClick={onLista} className="min-h-11 flex-1 rounded-xl bg-accent py-3 text-sm font-semibold text-accent-foreground">
            Ver lista
          </button>
        )}
      </div>
    </div>
  );
}

// Lista do treino em andamento: tempo, edição, progresso de cada exercício e terminar.
function TelaLista({
  nomeFicha,
  sessao,
  elapsed,
  agora,
  onPainel,
  onEditar,
  onAbrir,
  onTerminar,
}: {
  nomeFicha: string;
  sessao: Sessao;
  elapsed: number;
  agora: number;
  onPainel: () => void;
  onEditar: () => void;
  onAbrir: (id: string) => void;
  onTerminar: () => void;
}) {
  const pct = progressoTotal(sessao);
  const restSecs = sessao.restEndsAt === null ? null : Math.max(0, Math.ceil((sessao.restEndsAt - agora) / 1000));
  const descansoAcabou = sessao.restEndsAt !== null && agora >= sessao.restEndsAt;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-background text-foreground">
      <div className="flex items-center justify-between border-b border-border/40 px-4 pt-[env(safe-area-inset-top)]">
        <button onClick={onPainel} className="flex min-h-11 items-center gap-1 py-3.5 text-muted-foreground hover:text-foreground">
          <ChevronLeft className="h-5 w-5" />
          <span className="text-sm">Treinos</span>
        </button>
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Timer className="h-4 w-4" />
          <span className="font-mono text-sm font-medium text-foreground">{formatTime(elapsed)}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Em andamento</p>
            <h2 className="truncate font-display text-2xl font-bold leading-tight">{nomeFicha}</h2>
          </div>
          <button
            onClick={onEditar}
            aria-label="Editar treino"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground"
          >
            <Pencil className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-border/50 bg-card/60 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Treino</p>
            <p className="font-display text-2xl font-bold text-accent">{pct}%</p>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-accent transition-all" style={{ width: `${pct}%` }} />
          </div>
          {sessao.restEndsAt !== null && (
            <p className="mt-3 text-sm">
              <span className="text-muted-foreground">Descanso </span>
              <span className="font-mono font-medium">{descansoAcabou ? "pronto" : formatTime(restSecs ?? 0)}</span>
            </p>
          )}
        </div>

        <div className="mt-4 space-y-2">
          {ativos(sessao).map((item) => {
            const p = progresso(sessao, item);
            return (
              <button
                key={item.id}
                onClick={() => onAbrir(item.id)}
                className="flex min-h-16 w-full items-center gap-3 rounded-xl border border-border/50 bg-card/60 p-3 text-left active:scale-[0.99]"
              >
                <ExerciseThumbnail name={item.nome} size={48} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.nome}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {item.config.targetSets} × {item.config.targetReps} reps · {p.feitas}/{p.alvo} séries
                  </p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full bg-accent" style={{ width: `${p.pct}%` }} />
                  </div>
                </div>
                <span className="w-10 text-right font-display text-sm font-bold">{p.pct}%</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-border/40 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button onClick={onTerminar} className="min-h-11 w-full rounded-xl bg-accent py-3 text-sm font-semibold text-accent-foreground">
          Terminar treino
        </button>
      </div>
    </div>
  );
}

// Edição do treino. Trabalha numa cópia (rascunho): X sai sem mudar nada. Salvar pergunta o alcance.
function TelaEditar({
  nomeFicha,
  sessao,
  elapsed,
  onCancelar,
  onSalvar,
}: {
  nomeFicha: string;
  sessao: Sessao;
  elapsed: number;
  onCancelar: () => void;
  onSalvar: (rascunho: Sessao, naFicha: boolean) => void;
}) {
  const cacheMeta = useStore((s) => s.cacheExerciseMeta);
  const cacheGif = useStore((s) => s.cacheExerciseGif);

  const [rascunho, setRascunho] = useState<Sessao>(sessao);
  const [biblioteca, setBiblioteca] = useState<null | { modo: "adicionar" } | { modo: "trocar"; id: string }>(null);
  const [dialogo, setDialogo] = useState<DialogoSpec | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [arrasto, setArrasto] = useState<{ id: string; startY: number; dy: number; de: number; para: number } | null>(null);

  const itens = ativos(rascunho);
  const nomesAtivos = itens.map((i) => i.nome);

  const aplicar = (res: ResultadoEdicao) => {
    if (!res.sessao) return setErro(res.erro);
    setErro(null);
    setRascunho(res.sessao);
  };

  const registrar = (exs: CatalogExercise[]) => {
    const metas: Record<string, ExerciseMeta> = {};
    exs.forEach((ex) => {
      const name = displayName(ex);
      if (ex.img?.[0]) cacheGif(name, ex.img[0]);
      metas[name] = metaFromCatalog(ex);
    });
    cacheMeta(metas);
  };

  const pedeRemover = (item: ItemSessao) => {
    const n = seriesDo(rascunho, item.id).length;
    const fazer = () => {
      setDialogo(null);
      aplicar(remover(rascunho, item.id));
    };
    if (n === 0) return fazer();
    setDialogo({
      titulo: "Remover exercício?",
      texto: `${item.nome} tem ${n} série(s) feita(s). Elas continuam no resumo do treino, mas o exercício sai da lista.`,
      botoes: [
        { rotulo: "Remover", perigo: true, onClick: fazer },
        { rotulo: "Cancelar", onClick: () => setDialogo(null) },
      ],
    });
  };

  const pedeTrocar = (id: string, nome: string) => {
    const item = rascunho.itens.find((i) => i.id === id);
    if (!item) return;
    const fazer = () => {
      setDialogo(null);
      aplicar(trocar(rascunho, id, nome));
    };
    const n = seriesDo(rascunho, id).length;
    if (n === 0) return fazer();
    setDialogo({
      titulo: "Trocar exercício?",
      texto: `${item.nome} tem ${n} série(s) feita(s). Elas ficam registradas nele, e ${nome} entra no lugar.`,
      botoes: [
        { rotulo: "Trocar", perigo: true, onClick: fazer },
        { rotulo: "Cancelar", onClick: () => setDialogo(null) },
      ],
    });
  };

  const aoEscolherNaBiblioteca = (exs: CatalogExercise[]) => {
    const modo = biblioteca;
    setBiblioteca(null);
    if (!modo || exs.length === 0) return;
    registrar(exs);
    if (modo.modo === "trocar") return pedeTrocar(modo.id, displayName(exs[0]));
    const nomes = exs.map(displayName);
    const antes = rascunho;
    const depois = adicionar(rascunho, nomes);
    if (depois === antes) return setErro("Esses exercícios já estão na lista.");
    setErro(null);
    setRascunho(depois);
  };

  const pedeSalvar = () => {
    setDialogo({
      titulo: "Salvar as mudanças?",
      texto: "Só hoje muda só este treino. Na ficha também troca a ficha para as próximas vezes.",
      botoes: [
        { rotulo: "Só hoje", principal: true, onClick: () => { setDialogo(null); onSalvar(rascunho, false); } },
        { rotulo: "Na ficha também", onClick: () => { setDialogo(null); onSalvar(rascunho, true); } },
        { rotulo: "Cancelar", onClick: () => setDialogo(null) },
      ],
    });
  };

  // Arrastar pela alça (ponteiro). Os botões Subir e Descer fazem o mesmo.
  const aoApertarAlca = (e: ReactPointerEvent, index: number, id: string) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setArrasto({ id, startY: e.clientY, dy: 0, de: index, para: index });
  };
  const aoMoverAlca = (e: ReactPointerEvent) => {
    if (!arrasto) return;
    const dy = e.clientY - arrasto.startY;
    const para = Math.min(itens.length - 1, Math.max(0, arrasto.de + Math.round(dy / ALTURA_LINHA)));
    setArrasto({ ...arrasto, dy, para });
  };
  const aoSoltarAlca = () => {
    if (!arrasto) return;
    const ids = itens.map((i) => i.id);
    const [movido] = ids.splice(arrasto.de, 1);
    ids.splice(arrasto.para, 0, movido);
    const { de, para } = arrasto;
    setArrasto(null);
    if (para !== de) setRascunho((r) => reordenar(r, ids));
  };
  const deslocamento = (j: number) => {
    if (!arrasto) return 0;
    if (j === arrasto.de) return arrasto.dy;
    if (arrasto.de < j && j <= arrasto.para) return -ALTURA_LINHA;
    if (arrasto.para <= j && j < arrasto.de) return ALTURA_LINHA;
    return 0;
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-background text-foreground">
      <div className="flex items-center justify-between border-b border-border/40 px-4 pt-[env(safe-area-inset-top)]">
        <button onClick={onCancelar} aria-label="Sair sem salvar" className="flex h-11 w-11 items-center justify-center text-muted-foreground hover:text-foreground">
          <X className="h-5 w-5" />
        </button>
        <div className="min-w-0 px-2 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Editar treino</p>
          <p className="truncate text-sm font-medium">{nomeFicha}</p>
        </div>
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Timer className="h-4 w-4" />
          <span className="font-mono text-sm font-medium text-foreground">{formatTime(elapsed)}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4 pt-4">
        {erro && <p className="mb-3 rounded-xl border border-destructive/50 px-3 py-2 text-xs text-destructive">{erro}</p>}
        <div className="relative" style={{ height: itens.length * ALTURA_LINHA }}>
          {itens.map((item, j) => {
            const feitas = seriesDo(rascunho, item.id).length;
            const emArrasto = arrasto?.id === item.id;
            return (
              <div
                key={item.id}
                className="absolute left-0 right-0"
                style={{
                  top: j * ALTURA_LINHA,
                  height: ALTURA_LINHA,
                  transform: `translateY(${deslocamento(j)}px)`,
                  transition: arrasto ? (emArrasto ? "none" : "transform 150ms") : "transform 150ms",
                  zIndex: emArrasto ? 10 : undefined,
                }}
              >
                <div className="flex h-full flex-col justify-center rounded-xl border border-border/50 bg-card/60 px-2 py-2">
                  <div className="flex items-center gap-2">
                    <button
                      aria-label={`Arrastar ${item.nome}`}
                      onPointerDown={(e) => aoApertarAlca(e, j, item.id)}
                      onPointerMove={aoMoverAlca}
                      onPointerUp={aoSoltarAlca}
                      onPointerCancel={aoSoltarAlca}
                      style={{ touchAction: "none" }}
                      className="flex h-11 w-9 shrink-0 cursor-grab items-center justify-center text-muted-foreground"
                    >
                      <GripVertical className="h-5 w-5" />
                    </button>
                    <ExerciseThumbnail name={item.nome} size={40} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.nome}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {item.config.targetSets} × {item.config.targetReps} reps · {feitas} feita(s)
                      </p>
                    </div>
                  </div>
                  <div className="mt-1 grid grid-cols-4 gap-1">
                    <button
                      onClick={() => setRascunho((r) => mover(r, item.id, -1))}
                      disabled={j === 0}
                      className="flex min-h-11 items-center justify-center gap-1 rounded-lg border border-border text-xs disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" /> Subir
                    </button>
                    <button
                      onClick={() => setRascunho((r) => mover(r, item.id, 1))}
                      disabled={j === itens.length - 1}
                      className="flex min-h-11 items-center justify-center gap-1 rounded-lg border border-border text-xs disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" /> Descer
                    </button>
                    <button
                      onClick={() => setBiblioteca({ modo: "trocar", id: item.id })}
                      className="flex min-h-11 items-center justify-center gap-1 rounded-lg border border-border text-xs"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" /> Trocar
                    </button>
                    <button
                      onClick={() => pedeRemover(item)}
                      className="flex min-h-11 items-center justify-center gap-1 rounded-lg border border-destructive/60 text-xs text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remover
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={() => setBiblioteca({ modo: "adicionar" })}
          className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 py-3 text-sm text-muted-foreground hover:text-foreground"
        >
          <Plus className="h-4 w-4" /> Adicionar exercício
        </button>
      </div>

      <div className="border-t border-border/40 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button onClick={pedeSalvar} className="min-h-11 w-full rounded-xl bg-accent py-3 text-sm font-semibold text-accent-foreground">
          Salvar
        </button>
      </div>

      {biblioteca && (
        <ExerciseLibrary
          excluir={nomesAtivos}
          unico={biblioteca.modo === "trocar"}
          onClose={() => setBiblioteca(null)}
          onAdd={aoEscolherNaBiblioteca}
        />
      )}
      {dialogo && <Dialogo spec={dialogo} onFechar={() => setDialogo(null)} />}
    </div>
  );
}

// ─── end-of-workout summary ───────────────────────────────────────────────────

type SessionSummary = {
  id: string;
  startedAt: string;
  endedAt: string;
  template: string;
  elapsedSec: number;
  sets: number;
  cardioShare: number;
  volume: number;
  prs: number;
  xp: number;
  bodyKg: number | null;
};

function SessionSummaryOverlay({
  summary,
  onSave,
  onClose,
}: {
  summary: SessionSummary;
  onSave: (intensity: Intensity, energy: EnergyEstimate) => void;
  onClose: () => void;
}) {
  const [picked, setPicked] = useState<Intensity | null>(null);
  const saved = useStore((s) => (s.trainingSessions ?? []).find((t) => t.id === summary.id));
  const fromWatch = saved?.kcalSource === "relogio" || saved?.kcalSource === "fc";
  const energy = picked
    ? estimateEnergy({
        intensity: picked,
        elapsedSec: summary.elapsedSec,
        totalSets: summary.sets,
        cardioShare: summary.cardioShare,
        bodyKg: summary.bodyKg,
      })
    : null;

  const choose = (i: Intensity) => {
    const e = estimateEnergy({
      intensity: i,
      elapsedSec: summary.elapsedSec,
      totalSets: summary.sets,
      cardioShare: summary.cardioShare,
      bodyKg: summary.bodyKg,
    });
    setPicked(i);
    onSave(i, e);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center">
      <div className="card-game animate-burst w-full max-w-md rounded-t-3xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:rounded-3xl">
        <p className="text-[10px] uppercase tracking-[0.22em] text-accent">Treino concluído</p>
        <h3 className="font-display text-2xl font-bold">{summary.template}</h3>

        <div className="mt-4 grid grid-cols-4 gap-2 text-center">
          <SummaryStat label="séries" value={summary.sets} />
          <SummaryStat label="volume" value={`${(summary.volume / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} t`} />
          <SummaryStat label="recordes" value={summary.prs} accent={summary.prs > 0} />
          <SummaryStat label="XP" value={`+${summary.xp}`} xp />
        </div>

        {!picked ? (
          <>
            <p className="font-display mt-6 text-lg font-bold">Como foi o treino?</p>
            <p className="text-xs text-muted-foreground">Sua resposta define o gasto calórico estimado.</p>
            <div className="mt-3 space-y-2">
              {(Object.keys(INTENSITY) as Intensity[]).map((i) => (
                <button
                  key={i}
                  onClick={() => choose(i)}
                  className="flex w-full items-center gap-3 rounded-xl border border-border bg-background/40 p-3 text-left transition-colors hover:border-accent"
                >
                  <span className="text-2xl">{INTENSITY[i].emoji}</span>
                  <div>
                    <p className="font-display font-bold">{INTENSITY[i].label}</p>
                    <p className="text-[11px] leading-snug text-muted-foreground">{INTENSITY[i].hint}</p>
                  </div>
                </button>
              ))}
            </div>
          </>
        ) : (
          energy && (
            <>
              <div className="mt-6 rounded-2xl border border-accent/40 bg-accent/10 p-4 text-center">
                <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Gasto estimado</p>
                <p className="font-display text-5xl font-bold text-accent">
                  {fromWatch ? saved!.kcal : energy.kcal}
                  <span className="ml-1 text-lg">kcal</span>
                </p>
                {fromWatch && (
                  <p className="text-[11px] text-xp">⌚ {KCAL_SOURCE_LABEL[saved!.kcalSource!]}</p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">
                  {INTENSITY[picked].label} · {energy.minutes} min · MET {energy.met.toLocaleString("pt-BR")} ·{" "}
                  {energy.bodyKg} kg
                </p>
                {!energy.bodyKgKnown && (
                  <p className="mt-1 text-[10px] text-destructive">Registre seu peso em Saúde para um cálculo mais preciso (usado 75 kg).</p>
                )}
              </div>
              {!fromWatch && (
                <p className="mt-2 text-center text-[10px] text-muted-foreground">
                  Estimativa (± 20–30%). Com o relógio fica mais preciso:
                </p>
              )}
              <WatchSync sessionId={summary.id} />
              <button
                onClick={onClose}
                className="font-display mt-4 w-full rounded-xl bg-accent py-3 text-lg font-bold uppercase text-accent-foreground glow-accent"
              >
                Concluir
              </button>
            </>
          )
        )}
      </div>
    </div>
  );
}

function SummaryStat({ label, value, accent, xp }: { label: string; value: string | number; accent?: boolean; xp?: boolean }) {
  return (
    <div className="rounded-xl bg-background/40 py-2">
      <p className={`font-display text-xl font-bold ${xp ? "text-xp" : accent ? "text-accent" : ""}`}>{value}</p>
      <p className="text-[9px] uppercase tracking-wider text-muted-foreground">{label}</p>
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

  const [view, setView] = useState<PageView>("panel");
  const [activeTemplate, setActiveTemplate] = useState<string | null>(null);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [sessao, setSessaoState] = useState<Sessao | null>(null);
  const [agora, setAgora] = useState(() => Date.now());
  const [dialogo, setDialogo] = useState<DialogoSpec | null>(null);
  const [retomado, setRetomado] = useState(false);

  const setSessao = useCallback((fn: (s: Sessao) => Sessao) => setSessaoState((s) => (s ? fn(s) : s)), []);
  const temSessao = sessao !== null;
  const tplDaSessao = sessao ? templates.find((t) => t.id === sessao.templateId) : undefined;
  const elapsed = sessao ? Math.max(0, Math.floor((agora - sessao.sessionStartMs) / 1000)) : 0;

  // Ao abrir o app, volta ao treino salvo, na tela em que estava.
  // Só depois de sessionLoaded a ficha pode ser dada como sumida (antes a loja ainda está chegando).
  const sessionLoaded = useStore((s) => s.sessionLoaded);
  const restauradoRef = useRef(false);
  useEffect(() => {
    if (restauradoRef.current || !sessionLoaded) return;
    restauradoRef.current = true;
    const bruto = lerTreinoBruto();
    if (!bruto) return;
    const tpl = templates.find((t) => t.id === bruto.templateId);
    if (!tpl) {
      apagarTreino();
      return;
    }
    const restaurada = restaurarTreino(bruto, tpl);
    if (!restaurada) {
      apagarTreino();
      return;
    }
    setActiveTemplate(tpl.id);
    setSessaoState(restaurada);
    setView(restaurada.tela === "painel" ? "panel" : "session");
    if (restaurada.tela !== "painel") {
      setRetomado(true);
      setTimeout(() => setRetomado(false), 3500);
    }
  }, [sessionLoaded, templates]);

  // Salva a sessão a cada mudança (série, exercício, tela, ordem).
  useEffect(() => {
    if (sessao) salvarTreino(sessao);
  }, [sessao]);

  // Relógio da sessão e do descanso. Corrige o horário ao voltar para o app.
  useEffect(() => {
    if (!temSessao) return;
    const atualiza = () => setAgora(Date.now());
    const id = setInterval(atualiza, 250);
    document.addEventListener("visibilitychange", atualiza);
    window.addEventListener("focus", atualiza);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", atualiza);
      window.removeEventListener("focus", atualiza);
    };
  }, [temSessao]);

  // Mantém a tela ligada durante o treino, se o aparelho permitir. Sem permissão, segue sem erro.
  useEffect(() => {
    if (!temSessao) return;
    let lock: WakeLockSentinel | null = null;
    let ativo = true;
    const pede = async () => {
      try {
        if (!ativo || document.visibilityState !== "visible") return;
        lock = (await navigator.wakeLock?.request("screen")) ?? null;
      } catch {
        // Negado ou sem suporte: o treino continua normalmente.
      }
    };
    pede();
    const aoVoltar = () => {
      if (document.visibilityState === "visible") pede();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      ativo = false;
      document.removeEventListener("visibilitychange", aoVoltar);
      lock?.release().catch(() => {});
    };
  }, [temSessao]);

  const metaMap = useStore((s) => s.exerciseMeta ?? {});
  const profileSex = useStore((s) => s.profile.sex);
  const profile = useStore((s) => s.profile);
  const weightLog = useStore((s) => s.weightLog);
  const bioHistory = useStore((s) => s.bioimpedanceHistory);
  const addTrainingSession = useStore((s) => s.addTrainingSession);
  const trainingSessions = useStore((s) => s.trainingSessions ?? []);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const todayKcal = trainingSessions.filter((t) => t.date === date).reduce((a, t) => a + t.kcal, 0);

  const today = workouts.filter((w) => w.date === date);
  const tonnage = Math.round(today.reduce((acc, w) => acc + volumeOf(w), 0));

  // Make sure every exercise we know about has muscles + photos attached.
  const knownNames = useMemo(
    () => [...new Set([...templates.flatMap((t) => t.exercises), ...workouts.map((w) => w.exercise)])],
    [templates, workouts],
  );
  useResolveMeta(knownNames);

  // /workout?ficha=ppl imports a ready-made plan (once — days that already exist are skipped).
  const signedIn = useStore((s) => !!s.user);
  const cacheMeta = useStore((s) => s.cacheExerciseMeta);
  const [imported, setImported] = useState<string | null>(null);
  const importPreset = async (id: string) => {
    const preset = PRESETS[id];
    if (!preset) return;
    try {
      const { templates: days, metas } = await buildPreset(preset);
      cacheMeta(metas);
      const have = new Set(useStore.getState().workoutTemplates.map((t) => t.name));
      const fresh = days.filter((d) => !have.has(d.name));
      fresh.forEach((d) => addWorkoutTemplate(d.name, d.exercises, d.configs));
      setImported(
        fresh.length ? `Ficha importada: ${fresh.length} treinos.` : "Essa ficha já estava nos seus treinos.",
      );
    } catch (e) {
      setImported(`Não consegui importar: ${e instanceof Error ? e.message : String(e)}`);
    }
  };
  const pplMissing = PRESETS.ppl.days.some((d) => !templates.some((t) => t.name === d.name));

  // Apply exercise swaps to preset days the user already imported (only those days).
  useEffect(() => {
    if (!sessionLoaded || !signedIn) return;
    const presetDays = new Set(Object.values(PRESETS).flatMap((p) => p.days.map((d) => d.name)));
    const stale = templates.filter(
      (t) => presetDays.has(t.name) && t.exercises.some((n) => PRESET_SWAPS[n]),
    );
    if (!stale.length) return;
    loadCatalog().then((catalog) => {
      const byId = new Map(catalog.map((e) => [e.id, e]));
      const metas: Record<string, ExerciseMeta> = {};
      for (const t of stale) {
        const configs = { ...(t.configs ?? {}) };
        const exercises = t.exercises.map((n) => {
          const swap = PRESET_SWAPS[n];
          if (!swap) return n;
          const [next, id] = swap;
          if (configs[n]) configs[next] = configs[n];
          delete configs[n];
          const ex = byId.get(id);
          if (ex) metas[next] = metaFromCatalog(ex);
          return next;
        });
        updateWorkoutTemplate(t.id, { exercises, configs });
      }
      cacheMeta(metas);
    });
  }, [sessionLoaded, signedIn, templates, updateWorkoutTemplate, cacheMeta]);
  useEffect(() => {
    // Wait for login + the cloud copy, otherwise the cloud state would overwrite the import.
    if (!sessionLoaded || !signedIn || typeof window === "undefined") return;
    const id = new URLSearchParams(window.location.search).get("ficha");
    if (!id || !PRESETS[id]) return;
    window.history.replaceState(null, "", window.location.pathname);
    void importPreset(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionLoaded, signedIn]);

  const weekLevels = useMemo(() => {
    const start = weekStartOf(date);
    return levelsOf(muscleLoad(workouts.filter((w) => w.date >= start), metaMap));
  }, [workouts, metaMap, date]);

  const weekStart = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - d.getDay());
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);
  const trainedDays = new Set(
    workouts.filter((w) => new Date(w.date).getTime() >= weekStart).map((w) => w.date),
  ).size;

  const nomeDaFicha = (id: string) => templates.find((t) => t.id === id)?.name ?? "treino";

  const handleOpenTemplate = (templateId: string) => {
    setActiveTemplate(templateId);
    setView("preview");
  };

  // Descarta o treino salvo (e o aviso agendado). Nada disso chega ao histórico.
  const descartar = () => {
    apagarTreino();
    cancelarAvisoDescansoAtual();
    setSessaoState(null);
    setView("panel");
    setRetomado(false);
  };

  const iniciarNovo = (tpl: WorkoutTemplate) => {
    setSessaoState(sessaoDeFicha(tpl, Date.now()));
    setActiveTemplate(tpl.id);
    setDialogo(null);
    setView("session");
  };

  const handleStartTemplate = () => {
    const tpl = templates.find((t) => t.id === activeTemplate);
    if (!tpl) return;
    if (sessao && sessao.templateId === tpl.id) {
      // Mesma ficha com treino aberto: continua o que já está feito.
      setSessao((s) => ({ ...s, tela: "lista" }));
      setView("session");
      return;
    }
    if (sessao) {
      setDialogo({
        titulo: "Treino em andamento",
        texto: `Você tem um treino de ${nomeDaFicha(sessao.templateId)} aberto. Continuar esse ou descartar e começar ${tpl.name}?`,
        botoes: [
          {
            rotulo: "Continuar o treino atual",
            principal: true,
            onClick: () => {
              setDialogo(null);
              setActiveTemplate(sessao.templateId);
              setSessao((s) => ({ ...s, tela: s.tela === "painel" ? "lista" : s.tela }));
              setView("session");
            },
          },
          {
            rotulo: "Descartar e começar este",
            perigo: true,
            onClick: () => {
              descartar();
              iniciarNovo(tpl);
            },
          },
          { rotulo: "Voltar", onClick: () => setDialogo(null) },
        ],
      });
      return;
    }
    iniciarNovo(tpl);
  };

  // Grava o treino no histórico (formato de sempre) e mostra o resumo.
  const finalizar = (s: Sessao) => {
    const tpl = templates.find((t) => t.id === s.templateId);
    const feitos = resumoFinal(s).map((e) => ({ name: e.nome, sets: e.sets, cardio: metaMap[e.nome]?.bodyPart === "cardio" }));
    apagarTreino();
    cancelarAvisoDescansoAtual();
    setSessaoState(null);
    if (tpl && feitos.length > 0) {
      // Read records *before* saving, so this session's sets can beat them.
      let prs = 0;
      feitos.forEach(({ name, sets }) => {
        const best = previousBest(workouts, name);
        const bestE1rm = best ? (estimate1RM(best.load, best.reps) ?? best.load) : 0;
        if (bestE1rm > 0 && sets.some((st) => (estimate1RM(st.load, st.reps) ?? 0) > bestE1rm)) prs++;
      });
      const totalSets = feitos.reduce((a, e) => a + e.sets.length, 0);
      const volume = Math.round(feitos.reduce((a, e) => a + e.sets.reduce((b, st) => b + st.load * st.reps, 0), 0));
      const cardioSets = feitos.filter((e) => e.cardio).reduce((a, e) => a + e.sets.length, 0);
      const firstToday = !workouts.some((w) => w.date === date);

      feitos.forEach(({ name, sets }) => {
        const avgReps = Math.round(sets.reduce((a, st) => a + st.reps, 0) / sets.length);
        const topLoad = Math.max(...sets.map((st) => st.load));
        addWorkout({ date, exercise: name, sets: sets.length, reps: avgReps, load: topLoad, setsDetail: sets });
      });
      // The training session itself is saved once the user says how hard it was.
      const endedMs = Date.now();
      setSummary({
        id: Math.random().toString(36).slice(2, 12),
        startedAt: new Date(s.sessionStartMs).toISOString(),
        endedAt: new Date(endedMs).toISOString(),
        template: tpl.name,
        elapsedSec: Math.floor((endedMs - s.sessionStartMs) / 1000),
        sets: totalSets,
        cardioShare: totalSets ? cardioSets / totalSets : 0,
        volume,
        prs,
        xp: totalSets * XP.set + (firstToday ? XP.workoutDay : 0),
        bodyKg: latestBodyWeight(weightLog, bioHistory, profile),
      });
    }
    setView("panel");
  };

  const handleTerminar = () => {
    if (!sessao) return;
    const falta = seriesFaltando(sessao);
    if (falta > 0) {
      setDialogo({
        titulo: "Terminar com séries faltando?",
        texto: `Faltam ${falta} série(s) em exercícios da lista. Terminar agora grava só o que foi feito.`,
        botoes: [
          { rotulo: "Terminar mesmo assim", principal: true, onClick: () => { setDialogo(null); finalizar(sessao); } },
          { rotulo: "Voltar ao treino", onClick: () => setDialogo(null) },
        ],
      });
      return;
    }
    finalizar(sessao);
  };

  // Salvar da edição: "Só hoje" muda só a sessão; "Na ficha também" grava a lista na ficha.
  const salvarEdicao = (rascunho: Sessao, naFicha: boolean) => {
    setSessao((s) => ({
      ...s,
      itens: rascunho.itens,
      feitas: { ...s.feitas, ...rascunho.feitas },
      itemAtualId: rascunho.itemAtualId ?? s.itemAtualId,
      tela: "lista",
    }));
    if (naFicha && tplDaSessao) {
      const f = paraFicha(rascunho);
      updateWorkoutTemplate(tplDaSessao.id, { exercises: f.exercises, configs: f.configs });
    }
  };

  const continuarPainel = () => {
    setSessao((s) => ({ ...s, tela: s.tela === "painel" ? "lista" : s.tela }));
    setView("session");
  };

  const voltarAoPainel = () => {
    setSessao((s) => ({ ...s, tela: "painel" }));
    setView("panel");
  };

  const dialogoEl = dialogo ? <Dialogo spec={dialogo} onFechar={() => setDialogo(null)} /> : null;

  // ── preview: the plan as a list, started on demand ──────────────────────────
  if (view === "preview") {
    const tpl = templates.find((t) => t.id === activeTemplate);
    if (tpl && !editingTemplateId) {
      return (
        <div className="fixed inset-0 z-50 mx-auto max-w-xl bg-background">
          <TemplatePreview
            tpl={tpl}
            onBack={() => setView("panel")}
            onStart={handleStartTemplate}
            onEdit={() => setEditingTemplateId(tpl.id)}
          />
          {dialogoEl}
        </div>
      );
    }
  }

  // ── session view (full-screen overlay): lista, exercício ou edição ─────────
  if (view === "session") {
    if (!sessao || !tplDaSessao) {
      setView("panel");
      return null;
    }
    const itemAtivo = itemPorId(sessao, sessao.itemAtualId);
    const itemMostrado = itemAtivo && itemAtivo.ativo ? itemAtivo : ativos(sessao)[0];
    return (
      <div className="fixed inset-0 z-50 bg-background">
        {sessao.tela === "editar" ? (
          <TelaEditar
            key="editar"
            nomeFicha={tplDaSessao.name}
            sessao={sessao}
            elapsed={elapsed}
            onCancelar={() => setSessao((s) => ({ ...s, tela: "lista" }))}
            onSalvar={salvarEdicao}
          />
        ) : sessao.tela === "exercicio" && itemMostrado ? (
          <TelaExercicio
            key={itemMostrado.id}
            sessao={sessao}
            item={itemMostrado}
            elapsed={elapsed}
            agora={agora}
            setSessao={setSessao}
            onLista={() => setSessao((s) => ({ ...s, tela: "lista" }))}
            onAgendarAviso={avisarFimDescanso}
          />
        ) : (
          <TelaLista
            nomeFicha={tplDaSessao.name}
            sessao={sessao}
            elapsed={elapsed}
            agora={agora}
            onPainel={voltarAoPainel}
            onEditar={() => setSessao((s) => ({ ...s, tela: "editar" }))}
            onAbrir={(id) => setSessao((s) => abrirExercicio(s, id))}
            onTerminar={handleTerminar}
          />
        )}
        {retomado && (
          <div className="pointer-events-none absolute left-1/2 top-20 z-50 -translate-x-1/2 rounded-full bg-accent px-4 py-1.5 text-xs font-medium text-accent-foreground shadow">
            Treino retomado
          </div>
        )}
        {dialogoEl}
      </div>
    );
  }

  // ── panel view ──────────────────────────────────────────────────────────────
  return (
    <AppShell title="Treinos">
      {imported && (
        <button
          onClick={() => setImported(null)}
          className="mb-3 w-full rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-left text-sm"
        >
          ✅ {imported} <span className="text-muted-foreground">(toque para fechar)</span>
        </button>
      )}
      {summary && (
        <SessionSummaryOverlay
          summary={summary}
          onSave={(intensity, energy) =>
            addTrainingSession({
              id: summary.id,
              startedAt: summary.startedAt,
              endedAt: summary.endedAt,
              kcalSource: "estimativa",
              estimateKcal: energy.kcal,
              date,
              template: summary.template,
              minutes: energy.minutes,
              sets: summary.sets,
              volumeKg: summary.volume,
              kcal: energy.kcal,
              met: energy.met,
              intensity,
              prs: summary.prs,
            })
          }
          onClose={() => setSummary(null)}
        />
      )}

      {/* Treino em andamento (guardado no aparelho) */}
      {sessao && tplDaSessao && (
        <Section title="Treino em andamento">
          <Card>
            <p className="text-[10px] uppercase tracking-[0.2em] text-accent">Treino em andamento</p>
            <p className="mt-1 font-display text-lg font-bold">{tplDaSessao.name}</p>
            <p className="text-xs text-muted-foreground">
              {formatTime(elapsed)} · {progressoTotal(sessao)}% feito
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={continuarPainel} className="min-h-11 rounded-xl bg-accent py-3 text-sm font-semibold text-accent-foreground">
                Continuar
              </button>
              <button
                onClick={() =>
                  setDialogo({
                    titulo: "Descartar treino?",
                    texto: "O treino em andamento e as séries feitas nele serão apagados. Isso não tem volta.",
                    botoes: [
                      { rotulo: "Descartar", perigo: true, onClick: () => { setDialogo(null); descartar(); } },
                      { rotulo: "Cancelar", onClick: () => setDialogo(null) },
                    ],
                  })
                }
                className="min-h-11 rounded-xl border border-destructive py-3 text-sm font-semibold text-destructive"
              >
                Descartar
              </button>
            </div>
          </Card>
        </Section>
      )}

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
              {todayKcal > 0 && (
                <p className="mt-1 text-xs text-accent">🔥 {todayKcal} kcal gastas hoje</p>
              )}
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

      {/* Muscle map of the week */}
      <Section title="Músculos da semana">
        <Card>
          <BodyMap levels={weekLevels} body={profileSex === "feminino" ? "female" : "male"} />
          <div className="mt-2">
            <BodyMapLegend />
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
        {pplMissing && (
          <button
            onClick={() => importPreset("ppl")}
            className="mb-3 flex w-full items-center justify-between rounded-xl border border-dashed border-accent/50 px-4 py-3 text-left text-sm hover:bg-accent/5"
          >
            <span>
              <b>Importar ficha PPL</b>
              <span className="block text-[11px] text-muted-foreground">
                Push · Pull · Quadríceps · Posterior — 3×12, descanso 45 s
              </span>
            </span>
            <Plus className="h-4 w-4 text-accent" />
          </button>
        )}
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
                onStart={handleOpenTemplate}
                onDelete={removeWorkoutTemplate}
                onEdit={(id) => setEditingTemplateId(id)}
                onDuplicate={duplicateWorkoutTemplate}
              />
            );
          })
        )}
      </Section>

      {/* Recent training sessions */}
      {trainingSessions.length > 0 && (
        <Section title="Últimos treinos">
          <div className="space-y-2">
            {[...trainingSessions]
              .sort((a, b) => (b.endedAt ?? b.date).localeCompare(a.endedAt ?? a.date))
              .slice(0, 5)
              .map((t) => (
                <div key={t.id} className="card-game flex items-center gap-3 rounded-xl px-3 py-2.5">
                  <span className="text-lg">{INTENSITY[t.intensity].emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{t.template}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {new Date((t.endedAt ?? t.date + "T12:00:00")).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} ·{" "}
                      {t.minutes} min · {t.sets} séries{t.hr ? ` · ♥ ${t.hr.avg} bpm` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-lg font-bold leading-none text-accent">{t.kcal}</p>
                    <p className="text-[9px] uppercase text-muted-foreground">
                      kcal{t.kcalSource === "relogio" || t.kcalSource === "fc" ? " ⌚" : ""}
                    </p>
                  </div>
                  <WatchSync sessionId={t.id} compact />
                </div>
              ))}
          </div>
        </Section>
      )}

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
      {dialogoEl}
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
  const cacheExerciseMeta = useStore((s) => s.cacheExerciseMeta);
  const [name, setName] = useState(initialTemplate?.name ?? "");
  const [selected, setSelected] = useState<SelectedEx[]>(() => {
    if (!initialTemplate) return [];
    return initialTemplate.exercises.map((exName) => {
      const cfg = initialTemplate.configs?.[exName] ?? DEFAULT_CONFIG;
      return {
        name: exName,
        targetSets: cfg.targetSets,
        targetReps: cfg.targetReps,
        restSeconds: cfg.restSeconds,
        repMin: cfg.repMin,
        progression: cfg.progression,
      };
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
    selected.forEach(({ name: n, targetSets, targetReps, restSeconds, repMin, progression }) => {
      configs[n] = { targetSets, targetReps, restSeconds, repMin, progression };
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
                    <div className="grid grid-cols-4 gap-2">
                      {(
                        [
                          { key: "targetSets", label: "Séries" },
                          { key: "repMin", label: "Reps mín" },
                          { key: "targetReps", label: "Reps máx" },
                          { key: "restSeconds", label: "Desc (s)" },
                        ] as const
                      ).map(({ key, label }) => (
                        <div key={key}>
                          <p className="mb-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                            {label}
                          </p>
                          <input
                            type="number"
                            value={key === "repMin" ? (ex.repMin ?? Math.max(1, ex.targetReps - 4)) : ex[key]}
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
                    <div className="mt-2 flex items-center gap-2">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Progressão</p>
                      <select
                        value={ex.progression ?? "double"}
                        onChange={(e) => updateConfig(ex.name, { progression: e.target.value as ProgressionPolicy })}
                        className="flex-1 rounded-lg border border-border bg-background px-2 py-1 text-xs outline-none focus:border-accent"
                      >
                        {(Object.keys(POLICY_LABEL) as ProgressionPolicy[]).map((p) => (
                          <option key={p} value={p}>
                            {POLICY_LABEL[p]}
                          </option>
                        ))}
                      </select>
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
          onAdd={(exercises) => {
            const metas: Record<string, ExerciseMeta> = {};
            exercises.forEach((ex) => {
              const name = displayName(ex);
              if (ex.img?.[0]) cacheExerciseGif(name, ex.img[0]);
              metas[name] = metaFromCatalog(ex);
            });
            cacheExerciseMeta(metas);
            setSelected((prev) => {
              const existing = new Set(prev.map((e) => e.name));
              const toAdd = exercises
                .map(displayName)
                .filter((n) => !existing.has(n))
                .map((name) => ({ name, targetSets: 3, targetReps: 12, restSeconds: 90 }));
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
  excluir = [],
  unico = false,
}: {
  onClose: () => void;
  onAdd: (exercises: CatalogExercise[]) => void;
  excluir?: string[]; // nomes que não podem aparecer (já estão na lista)
  unico?: boolean; // escolha de um só (usado para trocar exercício)
}) {
  const excluirSet = useMemo(() => new Set(excluir.map((n) => n.trim().toLocaleLowerCase("pt-BR"))), [excluir]);
  const [catalog, setCatalog] = useState<CatalogExercise[] | null>(null);
  const [group, setGroup] = useState<string | null>(null);
  const [equipment, setEquipment] = useState<string | null>(null);
  const [onlyPhotos, setOnlyPhotos] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Map<string, CatalogExercise>>(new Map());
  const [limit, setLimit] = useState(60);

  useEffect(() => {
    loadCatalog().then(setCatalog).catch(() => setCatalog([]));
  }, []);
  useEffect(() => setLimit(60), [group, equipment, query, onlyPhotos]);

  const activeGroup = BODY_GROUPS.find((g) => g.id === group);
  const searching = query.trim().length > 0;
  const browsing = searching || !!activeGroup;

  // exercises in the chosen group (or the whole catalogue while searching)
  const pool = useMemo(() => {
    if (!catalog) return [];
    if (searching) return searchCatalog(catalog, query, 2000).filter((e) => !activeGroup || activeGroup.bps.includes(e.bp));
    if (!activeGroup) return [];
    return catalog
      .filter((e) => activeGroup.bps.includes(e.bp))
      .sort((a, b) => (a.img ? 0 : 1) - (b.img ? 0 : 1) || a.n.localeCompare(b.n, "pt-BR"));
  }, [catalog, searching, query, activeGroup]);

  const equipmentChips = useMemo(() => {
    const count = new Map<string, number>();
    for (const e of pool) count.set(e.eq, (count.get(e.eq) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
  }, [pool]);

  const list = useMemo(
    () =>
      pool.filter(
        (e) =>
          (!equipment || e.eq === equipment) &&
          (!onlyPhotos || e.img) &&
          !excluirSet.has(displayName(e).trim().toLocaleLowerCase("pt-BR")),
      ),
    [pool, equipment, onlyPhotos, excluirSet],
  );

  const groupCounts = useMemo(() => {
    const c: Record<string, number> = {};
    if (catalog) for (const g of BODY_GROUPS) c[g.id] = catalog.filter((e) => g.bps.includes(e.bp)).length;
    return c;
  }, [catalog]);

  const toggleExercise = (ex: CatalogExercise) =>
    setSelected((prev) => {
      if (unico) return new Map([[ex.id, ex]]);
      const next = new Map(prev);
      if (next.has(ex.id)) next.delete(ex.id);
      else next.set(ex.id, ex);
      return next;
    });

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-border bg-background">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            {activeGroup && (
              <button
                onClick={() => {
                  setGroup(null);
                  setEquipment(null);
                }}
                className="text-muted-foreground hover:text-foreground"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                Biblioteca · {catalog ? catalog.length.toLocaleString("pt-BR") : "…"} exercícios
              </p>
              <h3 className="font-display text-lg font-bold">{activeGroup ? activeGroup.label : searching ? "Busca" : "Exercícios"}</h3>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-border px-5 py-3">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar: supino, agachamento, rosca…"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          {query && (
            <button onClick={() => setQuery("")} className="text-muted-foreground">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {browsing && (
          <div className="flex gap-1.5 overflow-x-auto border-b border-border px-4 py-2 scrollbar-hide">
            <button
              onClick={() => setOnlyPhotos((v) => !v)}
              className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] ${onlyPhotos ? "border-accent bg-accent/15 text-accent" : "border-border text-muted-foreground"}`}
            >
              📷 Com foto
            </button>
            {equipmentChips.map(([eq, n]) => (
              <button
                key={eq}
                onClick={() => setEquipment((cur) => (cur === eq ? null : eq))}
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] ${equipment === eq ? "border-accent bg-accent/15 text-accent" : "border-border text-muted-foreground"}`}
              >
                {equipmentLabel(eq)} <span className="opacity-60">{n}</span>
              </button>
            ))}
          </div>
        )}

        {selected.size > 0 && (
          <div className="border-b border-border px-5 py-2">
            <span className="text-xs font-medium text-accent">Selecionado: {selected.size}</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {!catalog ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin text-accent" />
              <p className="text-sm">Carregando biblioteca…</p>
            </div>
          ) : !browsing ? (
            <div className="grid grid-cols-2 gap-3 p-4">
              {BODY_GROUPS.map((g) => {
                const picked = [...selected.values()].filter((e) => g.bps.includes(e.bp)).length;
                return (
                  <button
                    key={g.id}
                    onClick={() => setGroup(g.id)}
                    className="relative overflow-hidden rounded-2xl text-left"
                    style={{ background: `linear-gradient(135deg, ${g.color}, #16142a)`, minHeight: 96 }}
                  >
                    <div className="absolute right-0 top-0 h-24 w-24 translate-x-6 -translate-y-6 rounded-full bg-white opacity-10" />
                    <div className="relative p-4">
                      <p className="font-display text-xl font-bold text-white">{g.label}</p>
                      <p className="mt-1 text-[11px] text-white/50">{groupCounts[g.id] ?? 0} exercícios</p>
                      {picked > 0 && (
                        <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5">
                          <Check className="h-2.5 w-2.5 text-accent-foreground" />
                          <span className="text-[10px] font-medium text-accent-foreground">{picked}</span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {list.slice(0, limit).map((ex) => {
                const isSelected = selected.has(ex.id);
                return (
                  <button
                    key={ex.id}
                    onClick={() => toggleExercise(ex)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/30"
                  >
                    <div
                      className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl"
                      style={{ background: frameBg(ex.img ?? []) }}
                    >
                      {ex.img?.length ? (
                        <img src={ex.img[0]} alt={ex.n} className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <span className="font-display text-xl font-bold text-black/25">{ex.n[0]?.toUpperCase()}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium leading-snug">{displayName(ex)}</p>
                      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                        {equipmentLabel(ex.eq)} · {ex.tg}
                      </p>
                    </div>
                    <div
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                        isSelected ? "border-accent bg-accent" : "border-border/60"
                      }`}
                    >
                      {isSelected && <Check className="h-3.5 w-3.5 text-accent-foreground" strokeWidth={2.5} />}
                    </div>
                  </button>
                );
              })}
              {list.length > limit && (
                <button onClick={() => setLimit((l) => l + 100)} className="w-full py-4 text-xs uppercase tracking-wider text-accent">
                  Mostrar mais ({list.length - limit})
                </button>
              )}
              {list.length === 0 && <p className="py-12 text-center text-sm text-muted-foreground">Nenhum exercício encontrado.</p>}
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
            onClick={() => onAdd(Array.from(selected.values()))}
            disabled={selected.size === 0}
            className="flex-1 rounded-xl bg-accent py-3 text-xs font-medium uppercase tracking-wider text-accent-foreground disabled:opacity-30"
          >
            {unico ? "Escolher" : `Adicionar${selected.size > 0 ? ` (${selected.size})` : ""}`}
          </button>
        </div>
      </div>
    </div>
  );
}
