// Automatic progression — a compact port of openGym's progression rules (AGPL-3.0,
// github.com/DuarteSantos8/openGym, frontend/src/lib/progression.js), reduced to the
// two policies that matter most and adapted to daily-bloom's WorkoutEntry history.
//
// Everything is derived from history; nothing is stored. Reading a session honestly:
//   · every planned set done with at least the target reps → hit
//   · fewer reps, or fewer sets than planned               → miss
// so a session that fell apart never advances the load as if it had succeeded.
//
//   linear  hit every rep in every set → weight goes up. 3 misses in a row → deload 10 %.
//   double  work up through a rep range at the same weight. Reach the top of the range in
//           every set → weight goes up and reps go back to the bottom. Beating your best
//           at the current weight counts as progress, not as a stall.

import type { ExerciseConfig, WorkoutEntry, WorkoutSet } from "@/lib/store";

export const DELOAD_AFTER = 3;
export const DELOAD_FACTOR = 0.9;
export const DEFAULT_INCREMENT = 2.5;

export type Prescription = {
  load: number;
  repsMin: number;
  repsMax: number;
  reps: number; // what to aim for this session
  kind: "first" | "up" | "hold" | "deload" | "off";
  why: string;
};

type Session = { date: string; weight: number; sets: WorkoutSet[]; low: number; ok: boolean };

export const snap = (v: number, step = DEFAULT_INCREMENT) =>
  Math.max(0, Math.round(v / step) * step);

/** The sets of an entry, expanding legacy entries that only stored averages. */
export function setsOf(w: WorkoutEntry): WorkoutSet[] {
  if (w.setsDetail?.length) return w.setsDetail;
  return Array.from({ length: w.sets }, () => ({ reps: w.reps, load: w.load }));
}

export function rangeOf(cfg: ExerciseConfig): { min: number; max: number } {
  const max = Math.max(1, cfg.targetReps);
  const min = Math.min(max, Math.max(1, cfg.repMin ?? Math.max(1, max - 4)));
  return { min, max };
}

function sessionsFor(history: WorkoutEntry[], exercise: string, cfg: ExerciseConfig): Session[] {
  const { max } = rangeOf(cfg);
  return history
    .filter((w) => w.exercise === exercise && w.sets > 0)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((w) => {
      const sets = setsOf(w);
      const weight = Math.max(...sets.map((s) => s.load));
      const work = sets.filter((s) => s.load === weight);
      const low = Math.min(...work.map((s) => s.reps));
      const ok = work.length >= cfg.targetSets && work.every((s) => s.reps >= max);
      return { date: w.date, weight, sets, low, ok };
    });
}

function stallCount(sessions: Session[], policy: "linear" | "double"): number {
  let n = 0;
  for (let i = sessions.length - 1; i >= 0; i--) {
    if (sessions[i].ok) break;
    if (i < sessions.length - 1 && sessions[i].weight !== sessions[i + 1].weight) break;
    if (policy === "double") {
      const run: number[] = [];
      for (let j = i - 1; j >= 0 && sessions[j].weight === sessions[i].weight; j--)
        run.push(sessions[j].low);
      if (run.length && sessions[i].low > Math.max(...run)) break; // beat the best → progress
    }
    n++;
  }
  return n;
}

export function nextPrescription(
  history: WorkoutEntry[],
  exercise: string,
  cfg: ExerciseConfig,
): Prescription {
  const policy = cfg.progression ?? "double";
  const inc = cfg.increment ?? DEFAULT_INCREMENT;
  const { min, max } = rangeOf(cfg);
  const sessions = sessionsFor(history, exercise, cfg);
  const last = sessions[sessions.length - 1];

  if (!last) {
    return {
      load: 0,
      repsMin: min,
      repsMax: max,
      reps: policy === "double" ? min : max,
      kind: "first",
      why: "Primeira vez: escolha um peso que permita todas as repetições com boa técnica.",
    };
  }
  if (policy === "off") {
    return {
      load: last.weight,
      repsMin: min,
      repsMax: max,
      reps: max,
      kind: "off",
      why: "Progressão automática desligada — repete o peso da última sessão.",
    };
  }

  if (last.ok) {
    const load = snap(last.weight + inc, inc);
    return {
      load,
      repsMin: min,
      repsMax: max,
      reps: policy === "double" ? min : max,
      kind: "up",
      why:
        policy === "double"
          ? `Você fez ${max} reps em todas as séries com ${last.weight} kg — sobe para ${load} kg e volta para ${min} reps.`
          : `Todas as reps feitas com ${last.weight} kg — sobe ${inc} kg.`,
    };
  }

  const stalls = stallCount(sessions, policy);
  if (stalls >= DELOAD_AFTER && last.weight > 0) {
    const load = snap(last.weight * DELOAD_FACTOR, inc);
    return {
      load,
      repsMin: min,
      repsMax: max,
      reps: policy === "double" ? min : max,
      kind: "deload",
      why: `${stalls} sessões sem progresso em ${last.weight} kg — deload de 10% para ${load} kg e reconstruir.`,
    };
  }

  const aim = policy === "double" ? Math.min(max, Math.max(min, last.low + 1)) : max;
  return {
    load: last.weight,
    repsMin: min,
    repsMax: max,
    reps: aim,
    kind: "hold",
    why:
      policy === "double"
        ? `Mantém ${last.weight} kg e busca ${aim} reps (última: ${last.low}). Ao chegar em ${max} em todas, o peso sobe.`
        : `Mantém ${last.weight} kg até completar ${max} reps em todas as séries.`,
  };
}

/** Is this set a personal record (best estimated 1RM for the exercise so far)? */
export function previousBest(
  history: WorkoutEntry[],
  exercise: string,
): { load: number; reps: number } | null {
  let best: { load: number; reps: number; e: number } | null = null;
  for (const w of history) {
    if (w.exercise !== exercise) continue;
    for (const s of setsOf(w)) {
      const e = s.load * (1 + s.reps / 30);
      if (!best || e > best.e) best = { load: s.load, reps: s.reps, e };
    }
  }
  return best ? { load: best.load, reps: best.reps } : null;
}
