import type { ExerciseMeta } from "./store";
import { translateExerciseName } from "./exerciseTranslation";

const IMG_BASE =
  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";

export type FreeExercise = {
  id: string;
  name: string;
  force: string | null;
  level: string;
  mechanic: string | null;
  equipment: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
  category: string;
  images: string[];
};

export type BodyPartGroup = {
  id: string;
  label: string;
  color: string;
  muscles: string[];
};

export const BODY_PARTS: BodyPartGroup[] = [
  { id: "chest", label: "Peito", color: "#1e3a5f", muscles: ["chest"] },
  { id: "back", label: "Costas", color: "#1a2f4a", muscles: ["lats", "lower back", "middle back"] },
  { id: "legs", label: "Pernas", color: "#1e3050", muscles: ["quadriceps", "hamstrings", "glutes", "adductors", "abductors"] },
  { id: "calves", label: "Panturrilha", color: "#162a44", muscles: ["calves"] },
  { id: "shoulders", label: "Ombros", color: "#1c3352", muscles: ["shoulders", "traps"] },
  { id: "arms", label: "Bracos", color: "#162b44", muscles: ["biceps", "triceps", "forearms"] },
  { id: "core", label: "Core", color: "#152638", muscles: ["abdominals"] },
  { id: "neck", label: "Pescoco", color: "#16253a", muscles: ["neck"] },
];

const muscleToBodyPart = new Map<string, string>();
BODY_PARTS.forEach((bp) => bp.muscles.forEach((m) => muscleToBodyPart.set(m, bp.id)));

let _exercises: FreeExercise[] | null = null;
let _loadPromise: Promise<FreeExercise[]> | null = null;

async function loadExercises(): Promise<FreeExercise[]> {
  if (_exercises) return _exercises;
  if (_loadPromise) return _loadPromise;
  _loadPromise = fetch("/freeExercises.json")
    .then((r) => r.json())
    .then((data: FreeExercise[]) => {
      _exercises = data.map((e) => ({
        ...e,
        id: e.id ?? e.name.replace(/[^a-zA-Z0-9]+/g, "_"),
      }));
      return _exercises;
    });
  return _loadPromise;
}

export function getImageUrl(imagePath: string): string {
  return `${IMG_BASE}${imagePath}`;
}

export function getExerciseImages(exercise: FreeExercise): string[] {
  return exercise.images.map(getImageUrl);
}

export function getBodyPartForExercise(exercise: FreeExercise): string {
  const primary = exercise.primaryMuscles[0];
  return muscleToBodyPart.get(primary) ?? "core";
}

export async function getExercisesByBodyPart(bodyPartId: string): Promise<FreeExercise[]> {
  const exercises = await loadExercises();
  const bp = BODY_PARTS.find((b) => b.id === bodyPartId);
  if (!bp) return [];
  return exercises.filter((e) =>
    e.primaryMuscles.some((m) => bp.muscles.includes(m)),
  );
}

export async function getExerciseCount(bodyPartId: string): Promise<number> {
  const exercises = await loadExercises();
  const bp = BODY_PARTS.find((b) => b.id === bodyPartId);
  if (!bp) return 0;
  return exercises.filter((e) =>
    e.primaryMuscles.some((m) => bp.muscles.includes(m)),
  ).length;
}

export const loadAllExercises = () => loadExercises();

export function metaFromExercise(e: FreeExercise): ExerciseMeta {
  return {
    sourceName: e.name,
    primaryMuscles: e.primaryMuscles,
    secondaryMuscles: e.secondaryMuscles,
    equipment: e.equipment,
    mechanic: e.mechanic,
    images: getExerciseImages(e),
  };
}

/**
 * Finds the source exercise for names shown in the app (which are translated), using the
 * cached English→Portuguese map and the static translator. Unknown names are skipped.
 */
export async function resolveMetaForNames(
  names: string[],
  nameCache: Record<string, string>,
): Promise<Record<string, ExerciseMeta>> {
  if (names.length === 0) return {};
  const all = await loadExercises();
  const norm = (x: string) => x.trim().toLowerCase();
  const byDisplay = new Map<string, FreeExercise>();
  for (const e of all) {
    byDisplay.set(norm(e.name), e);
    const cached = nameCache[e.name];
    if (cached) byDisplay.set(norm(cached), e);
    byDisplay.set(norm(translateExerciseName(e.name)), e);
  }
  const out: Record<string, ExerciseMeta> = {};
  for (const n of names) {
    const e = byDisplay.get(norm(n));
    if (e) out[n] = metaFromExercise(e);
  }
  return out;
}
