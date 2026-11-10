// Ready-made workout plans, imported with /workout?ficha=<id>.
// Each exercise keeps the name the user knows from their old app and points at the openGym
// catalogue entry that matches it (muscles, photos, generated art).

import type { ExerciseConfig, ExerciseMeta } from "./store";
import { loadCatalog, metaFromCatalog } from "./catalog";

type PresetDay = { name: string; exercises: [name: string, catalogId: string][] };
export type Preset = { id: string; title: string; config: ExerciseConfig; days: PresetDay[] };

const STD: ExerciseConfig = { targetSets: 3, targetReps: 12, restSeconds: 45, progression: "double", repMin: 10 };

export const PRESETS: Record<string, Preset> = {
  ppl: {
    id: "ppl",
    title: "PPL — Push, Pull, Legs (quadríceps e posterior)",
    config: STD,
    days: [
      {
        name: "A · Push (peito, ombro, tríceps)",
        exercises: [
          ["Supino na máquina", "0576"],
          ["Supino reto com halteres", "0289"],
          ["Desenvolvimento de ombros na máquina", "0603"],
          ["Elevação lateral com halteres em pé", "0334"],
          ["Tríceps mergulho no aparelho", "1451"],
          ["Tríceps com barra V na polia", "0241"],
          ["Extensão de tríceps em pé na polia", "0194"],
          ["Extensão de tríceps sentado com halter", "2188"],
        ],
      },
      {
        name: "B · Pull (costas, bíceps, abdômen)",
        exercises: [
          ["Puxada frontal com pegada invertida", "0245"],
          ["Remada sentado com pegada fechada", "2661"],
          ["Remada sentado na máquina", "1350"],
          ["Remada curvada com barra", "0027"],
          ["Face pull em pé com corda", "5656"],
          ["Rosca com corda na polia", "0165"],
          ["Rosca alternada inclinada com halteres", "3682"],
          ["Elevação de pernas nas paralelas", "0826"],
        ],
      },
      {
        name: "C · Legs — Quadríceps",
        exercises: [
          ["Agachamento no Smith", "0770"],
          ["Leg press fechado", "1575"],
          ["Agachamento búlgaro", "0410"],
          ["Agachamento goblet", "1760"],
          ["Cadeira extensora", "0585"],
          ["Cadeira extensora unilateral", "1571"],
          ["Panturrilha no aparelho", "2289"],
        ],
      },
      {
        name: "D · Legs — Posterior e glúteo",
        exercises: [
          ["Mesa flexora unilateral", "1590"],
          ["Cadeira flexora", "0599"],
          ["Agachamento sumô com halter", "5121"],
          ["Afundo invertido no step", "7326"],
          ["Cadeira abdutora", "0597"],
          ["Elevação de gêmeos sentado", "0594"],
        ],
      },
    ],
  },
};

/** Exercises swapped after a preset was first published: old name → [new name, catalogue id]. */
export const PRESET_SWAPS: Record<string, [name: string, catalogId: string]> = {
  "Tríceps com barra reta na polia": ["Tríceps com barra V na polia", "0241"],
};

/** Templates + exercise metadata for one preset, ready for the store. */
export async function buildPreset(p: Preset) {
  const catalog = await loadCatalog();
  const byId = new Map(catalog.map((e) => [e.id, e]));
  const metas: Record<string, ExerciseMeta> = {};
  const templates = p.days.map((d) => {
    const configs: Record<string, ExerciseConfig> = {};
    for (const [name, id] of d.exercises) {
      configs[name] = { ...p.config };
      const ex = byId.get(id);
      if (ex) metas[name] = metaFromCatalog(ex);
    }
    return { name: d.name, exercises: d.exercises.map(([n]) => n), configs };
  });
  return { templates, metas };
}
