// Estimated one-rep max. Ported from openGym (AGPL-3.0, github.com/DuarteSantos8/openGym,
// frontend/src/lib/onerm.js) and adapted to daily-bloom's data model.
//
// The formulas are submaximal-load estimators: they agree closely at low reps and drift
// apart as reps rise, so above REP_CAP we refuse to guess rather than print a fantasy.

export const REP_CAP = 12;

export const FORMULAS = {
  epley: (w: number, r: number) => w * (1 + r / 30),
  brzycki: (w: number, r: number) => (w * 36) / (37 - r),
  lombardi: (w: number, r: number) => w * Math.pow(r, 0.1),
  oconner: (w: number, r: number) => w * (1 + r / 40),
  mayhew: (w: number, r: number) => (w * 100) / (52.2 + 41.9 * Math.exp(-0.055 * r)),
  wathan: (w: number, r: number) => (w * 100) / (48.8 + 53.8 * Math.exp(-0.075 * r)),
  lander: (w: number, r: number) => (w * 100) / (101.3 - 2.67123 * r),
} as const;

export type FormulaId = keyof typeof FORMULAS;

/** Single-formula estimate (Epley by default). null when it can't be estimated honestly. */
export function estimate1RM(
  weight: number,
  reps: number,
  formula: FormulaId = "epley",
): number | null {
  if (!(weight > 0) || !(reps > 0)) return null;
  if (reps === 1) return weight;
  if (reps > REP_CAP) return null;
  return Math.round(FORMULAS[formula](weight, reps) * 10) / 10;
}

/** Average of all formulas — steadier in the 6–12 rep range. */
export function ensemble1RM(weight: number, reps: number): number | null {
  if (!(weight > 0) || !(reps > 0)) return null;
  if (reps === 1) return weight;
  if (reps > REP_CAP) return null;
  const values = Object.values(FORMULAS).map((f) => f(weight, reps));
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
}

/** Best estimate across a list of sets. */
export function best1RM(sets: { reps: number; load: number }[]): number | null {
  let best: number | null = null;
  for (const s of sets) {
    const e = estimate1RM(s.load, s.reps);
    if (e !== null && (best === null || e > best)) best = e;
  }
  return best;
}

/** Load for a given rep target at a given 1RM (inverse Epley). */
export function loadForReps(oneRm: number, reps: number): number {
  return reps <= 1 ? oneRm : oneRm / (1 + reps / 30);
}
