import rawExercises from "@/data/freeExercises.json";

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
  { id: "arms", label: "Braços", color: "#162b44", muscles: ["biceps", "triceps", "forearms"] },
  { id: "core", label: "Core", color: "#152638", muscles: ["abdominals"] },
  { id: "neck", label: "Pescoço", color: "#16253a", muscles: ["neck"] },
];

const muscleToBodyPart = new Map<string, string>();
BODY_PARTS.forEach((bp) => bp.muscles.forEach((m) => muscleToBodyPart.set(m, bp.id)));

const exercises: FreeExercise[] = (rawExercises as FreeExercise[]).map((e) => ({
  ...e,
  id: e.id ?? e.name.replace(/[^a-zA-Z0-9]+/g, "_"),
}));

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

export function getBodyPartColor(exercise: FreeExercise): string {
  const bpId = getBodyPartForExercise(exercise);
  return BODY_PARTS.find((bp) => bp.id === bpId)?.color ?? "#152638";
}

export function getExercisesByBodyPart(bodyPartId: string): FreeExercise[] {
  const bp = BODY_PARTS.find((b) => b.id === bodyPartId);
  if (!bp) return [];
  return exercises.filter((e) =>
    e.primaryMuscles.some((m) => bp.muscles.includes(m)),
  );
}

export function searchExercises(query: string): FreeExercise[] {
  if (query.trim().length < 2) return [];
  const q = query.toLowerCase();
  return exercises.filter(
    (e) =>
      e.name.toLowerCase().includes(q) ||
      e.primaryMuscles.some((m) => m.toLowerCase().includes(q)) ||
      e.equipment.toLowerCase().includes(q),
  );
}

export function findExerciseByName(name: string): FreeExercise | undefined {
  return exercises.find((e) => e.name === name);
}

export function getAllExercises(): FreeExercise[] {
  return exercises;
}
