import type { ExerciseConfig } from "../store";

const SEC_PER_REP = 3; // ~1 s up, ~2 s down
const SETUP_SEC = 75; // walk to the station, adjust the seat, pick the load

/** Rough length of one exercise: work + rest between sets + setup. */
export function exerciseSeconds(cfg: ExerciseConfig): number {
  const sets = Math.max(1, cfg.targetSets);
  return sets * cfg.targetReps * SEC_PER_REP + (sets - 1) * cfg.restSeconds + SETUP_SEC;
}

/** Rough length of a whole plan, in minutes (rounded to 5). */
export function estimateWorkoutMinutes(exercises: string[], configs: Record<string, ExerciseConfig> | undefined, fallback: ExerciseConfig): number {
  const sec = exercises.reduce((a, n) => a + exerciseSeconds(configs?.[n] ?? fallback), 0);
  return Math.max(5, Math.round(sec / 60 / 5) * 5);
}
