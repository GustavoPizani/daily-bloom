// Energy estimate for a workout: kcal ≈ MET × body weight (kg) × hours.
//
// The intensity is the lifter's own answer at the end of the session ("how was it?"),
// mapped to the MET values the Compendium of Physical Activities gives for resistance
// training. Cardio exercises in the session pull the MET up. It is an estimate (±20–30 %).

import type { BioimpedanceReading, UserProfile } from "@/lib/store";

export type Intensity = "leve" | "moderado" | "intenso";

export const INTENSITY: Record<Intensity, { label: string; met: number; hint: string; emoji: string }> = {
  leve: { label: "Leve", met: 3.5, hint: "Descansos longos, deu para conversar, sobrou bastante energia", emoji: "🙂" },
  moderado: { label: "Moderado", met: 5.0, hint: "Cansou, mas manteve o ritmo; últimas reps exigiram esforço", emoji: "😤" },
  intenso: { label: "Intenso", met: 6.0, hint: "Perto da falha, descansos curtos, saiu exausto", emoji: "🔥" },
};

const CARDIO_MET = 7.0;

export type EnergyEstimate = {
  kcal: number;
  met: number;
  minutes: number; // duration used for the estimate
  bodyKg: number;
  bodyKgKnown: boolean;
};

/** Latest known body weight: weigh-ins, then bioimpedance, then the profile. */
export function latestBodyWeight(
  weightLog: Record<string, number>,
  bio: BioimpedanceReading[],
  profile: UserProfile,
): number | null {
  const lastLog = Object.entries(weightLog).sort(([a], [b]) => b.localeCompare(a))[0];
  const lastBio = [...bio].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (lastLog && (!lastBio || lastLog[0] >= lastBio.date)) return lastLog[1];
  if (lastBio?.weight) return lastBio.weight;
  return profile.weight ?? null;
}

export function estimateEnergy({
  intensity,
  elapsedSec,
  totalSets,
  cardioShare = 0,
  bodyKg,
}: {
  intensity: Intensity;
  elapsedSec: number;
  totalSets: number;
  cardioShare?: number; // 0..1, fraction of sets that are cardio exercises
  bodyKg: number | null;
}): EnergyEstimate {
  // A session left open on the phone shouldn't count as training: cap at ~5 min per set + 10.
  const minutes = Math.max(1, Math.min(elapsedSec / 60, totalSets * 5 + 10));
  const base = INTENSITY[intensity].met;
  const met = base * (1 - cardioShare) + Math.max(base, CARDIO_MET) * cardioShare;
  const kg = bodyKg ?? 75;
  return {
    kcal: Math.round(met * kg * (minutes / 60)),
    met: Math.round(met * 10) / 10,
    minutes: Math.round(minutes),
    bodyKg: kg,
    bodyKgKnown: bodyKg !== null,
  };
}
