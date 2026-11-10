// Which body-map muscle each free-exercise-db muscle maps to, and the weekly load per
// muscle. Slugs and the "secondary counts 0.4" rule follow openGym (AGPL-3.0,
// github.com/DuarteSantos8/openGym, frontend/src/lib/muscles.js).

import type { ExerciseMeta, WorkoutEntry } from "@/lib/store";

export const MUSCLES = [
  "trapezius",
  "deltoids",
  "chest",
  "upper-back",
  "serratus",
  "biceps",
  "triceps",
  "forearm",
  "abs",
  "obliques",
  "lower-back",
  "gluteal",
  "quadriceps",
  "hamstring",
  "adductors",
  "hip-flexors",
  "calves",
  "tibialis",
] as const;
export type MuscleSlug = (typeof MUSCLES)[number];

export const INERT = ["head", "hair", "neck", "hands", "feet", "knees", "ankles"];

export const MUSCLE_NAME_PT: Record<MuscleSlug, string> = {
  trapezius: "Trapézio",
  deltoids: "Ombros",
  chest: "Peito",
  "upper-back": "Dorsais / costas",
  serratus: "Serrátil",
  biceps: "Bíceps",
  triceps: "Tríceps",
  forearm: "Antebraço",
  abs: "Abdômen",
  obliques: "Oblíquos",
  "lower-back": "Lombar",
  gluteal: "Glúteos",
  quadriceps: "Quadríceps",
  hamstring: "Posterior",
  adductors: "Adutores",
  "hip-flexors": "Flexores do quadril",
  calves: "Panturrilha",
  tibialis: "Canela",
};

// Muscle names used by the openGym catalogue (and free-exercise-db, for older entries)
// → body map slug. null = not drawable. Table from openGym's lib/muscles.js.
const ALIAS: Record<string, MuscleSlug | null> = {
  // catalogue targets
  abs: "abs",
  pectorals: "chest",
  biceps: "biceps",
  glutes: "gluteal",
  delts: "deltoids",
  triceps: "triceps",
  "upper back": "upper-back",
  lats: "upper-back",
  calves: "calves",
  quads: "quadriceps",
  forearms: "forearm",
  hamstrings: "hamstring",
  spine: "lower-back",
  traps: "trapezius",
  adductors: "adductors",
  "serratus anterior": "serratus",
  abductors: "gluteal",
  "levator scapulae": "trapezius",
  "cardiovascular system": null,
  // secondaries
  shoulders: "deltoids",
  deltoids: "deltoids",
  "rear deltoids": "deltoids",
  "rotator cuff": "deltoids",
  quadriceps: "quadriceps",
  core: "abs",
  abdominals: "abs",
  "lower abs": "abs",
  chest: "chest",
  "upper chest": "chest",
  "hip flexors": "hip-flexors",
  obliques: "obliques",
  "lower back": "lower-back",
  rhomboids: "upper-back",
  trapezius: "trapezius",
  back: "upper-back",
  "latissimus dorsi": "upper-back",
  brachialis: "biceps",
  soleus: "calves",
  shins: "tibialis",
  wrists: "forearm",
  "wrist flexors": "forearm",
  "wrist extensors": "forearm",
  "grip muscles": "forearm",
  groin: "adductors",
  "inner thighs": "adductors",
  ankles: null,
  feet: null,
  hands: null,
  "ankle stabilizers": null,
  sternocleidomastoid: null,
  // free-exercise-db only
  "middle back": "upper-back",
  neck: null,
};

const SECONDARY = 0.4;

export function muscleWeights(meta?: ExerciseMeta): Partial<Record<MuscleSlug, number>> {
  const out: Partial<Record<MuscleSlug, number>> = {};
  if (!meta) return out;
  if (meta.muscleMap) {
    for (const [slug, w] of Object.entries(meta.muscleMap)) {
      if ((MUSCLES as readonly string[]).includes(slug) && w > 0) out[slug as MuscleSlug] = w;
    }
    return out;
  }
  for (const m of meta.primaryMuscles) {
    const slug = ALIAS[m];
    if (slug) out[slug] = Math.max(out[slug] ?? 0, 1);
  }
  for (const m of meta.secondaryMuscles) {
    const slug = ALIAS[m];
    if (slug) out[slug] = Math.max(out[slug] ?? 0, SECONDARY);
  }
  return out;
}

/** Effective sets per muscle for the given entries. */
export function muscleLoad(
  entries: WorkoutEntry[],
  meta: Record<string, ExerciseMeta>,
): Partial<Record<MuscleSlug, number>> {
  const load: Partial<Record<MuscleSlug, number>> = {};
  for (const w of entries) {
    const weights = muscleWeights(meta[w.exercise]);
    for (const [slug, k] of Object.entries(weights) as [MuscleSlug, number][]) {
      load[slug] = (load[slug] ?? 0) + w.sets * k;
    }
  }
  return load;
}

/** 0..4 shade per muscle, relative to the hardest-worked one. */
export function levelsOf(load: Partial<Record<MuscleSlug, number>>): Record<MuscleSlug, number> {
  const max = Math.max(0, ...MUSCLES.map((m) => load[m] ?? 0));
  const lv = {} as Record<MuscleSlug, number>;
  for (const m of MUSCLES) {
    const v = load[m] ?? 0;
    lv[m] = !v || max <= 0 ? 0 : Math.max(1, Math.min(4, Math.ceil((v / max) * 4)));
  }
  return lv;
}

export const isCompound = (meta?: ExerciseMeta) => meta?.mechanic === "compound";
