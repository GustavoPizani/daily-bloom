// The exercise catalogue: openGym's library (github.com/DuarteSantos8/openGym, catalogue/,
// AGPL-3.0 / MIT for the ExerciseDB-derived entries) with its pt-BR translations, plus
// photos from free-exercise-db (public domain) wherever a matching exercise exists.
// Built into public/exercises/{index,details}.json.

import type { ExerciseMeta } from "./store";

export type CatalogExercise = {
  id: string;
  n: string; // pt-BR name (falls back to English)
  en: string; // English name
  bp: string; // body part
  eq: string; // equipment
  tg: string; // target muscle
  sm: string[]; // secondary muscles
  cat: string; // category
  mm?: Record<string, number>; // precise muscle-map weights
  hold?: boolean; // timed hold (plank, wall sit…)
  img?: string[]; // photos (start/end) when available
};

export type ExerciseDetails = { d: string; i: string[] };

let _index: CatalogExercise[] | null = null;
let _indexP: Promise<CatalogExercise[]> | null = null;
let _details: Record<string, ExerciseDetails> | null = null;
let _detailsP: Promise<Record<string, ExerciseDetails>> | null = null;

// Generated exercise art (public/exercise-art), keyed by catalogue id. Takes priority over photos.
let _art: Record<string, string[]> | null = null;
let _artP: Promise<Record<string, string[]>> | null = null;

export function loadArt(): Promise<Record<string, string[]>> {
  if (_art) return Promise.resolve(_art);
  _artP ??= fetch("/exercises/art.json")
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}))
    .then((d: Record<string, string[]>) => (_art = d));
  return _artP;
}

export function loadCatalog(): Promise<CatalogExercise[]> {
  if (_index) return Promise.resolve(_index);
  _indexP ??= Promise.all([fetch("/exercises/index.json").then((r) => r.json()), loadArt()]).then(
    ([d, art]: [CatalogExercise[], Record<string, string[]>]) =>
      (_index = d.map((e) => (art[e.id] ? { ...e, img: art[e.id] } : e))),
  );
  return _indexP;
}

export async function loadDetails(id: string): Promise<ExerciseDetails | null> {
  if (!_details) {
    _detailsP ??= fetch("/exercises/details.json")
      .then((r) => r.json())
      .then((d: Record<string, ExerciseDetails>) => (_details = d));
    await _detailsP;
  }
  return _details?.[id] ?? null;
}

export const displayName = (ex: CatalogExercise) => ex.n.charAt(0).toUpperCase() + ex.n.slice(1);

export type BodyGroup = { id: string; label: string; color: string; bps: string[] };

export const BODY_GROUPS: BodyGroup[] = [
  { id: "chest", label: "Peito", color: "#3a1f5f", bps: ["chest"] },
  { id: "back", label: "Costas", color: "#1f2f5f", bps: ["back"] },
  { id: "shoulders", label: "Ombros", color: "#2a2a66", bps: ["shoulders"] },
  { id: "arms", label: "Braços", color: "#4a1f4f", bps: ["upper arms"] },
  { id: "forearms", label: "Antebraço", color: "#33264f", bps: ["lower arms"] },
  { id: "legs", label: "Pernas", color: "#5a2a24", bps: ["upper legs"] },
  { id: "calves", label: "Panturrilha", color: "#4a2a1f", bps: ["lower legs"] },
  { id: "core", label: "Core", color: "#1f4a46", bps: ["waist"] },
  { id: "full", label: "Corpo inteiro", color: "#4f3a1a", bps: ["full body"] },
  { id: "cardio", label: "Cardio", color: "#5a1f33", bps: ["cardio"] },
  { id: "neck", label: "Pescoço", color: "#2a334a", bps: ["neck"] },
];

export const EQUIPMENT_PT: Record<string, string> = {
  "body weight": "Peso corporal",
  dumbbell: "Halteres",
  cable: "Cabo / polia",
  barbell: "Barra",
  "leverage machine": "Máquina",
  band: "Elástico",
  kettlebell: "Kettlebell",
  "resistance band": "Faixa elástica",
  weighted: "Com peso",
  "suspension trainer": "Suspensão (TRX)",
  "smith machine": "Smith",
  "stability ball": "Bola suíça",
  "medicine ball": "Medicine ball",
  "ez barbell": "Barra W",
  roller: "Rolo",
  "sled machine": "Leg press / trenó",
  "massage ball": "Bola de massagem",
  "weight plate": "Anilha",
  rope: "Corda",
  assisted: "Assistido",
  landmine: "Landmine",
  "bosu ball": "Bosu",
  sandbag: "Saco de areia",
  "trap bar": "Barra hexagonal",
  "olympic barbell": "Barra olímpica",
  "stationary bike": "Bicicleta",
  "elliptical machine": "Elíptico",
  "wheel roller": "Roda abdominal",
};

export const equipmentLabel = (eq: string) => EQUIPMENT_PT[eq] ?? eq;

// Compound lift detection, read off the name (openGym, frontend/src/lib/warmup-ramp.js).
const COMPOUND =
  /squat|deadlift|\bpress\b|\brow\b|rowing|pull-?up|chin-?up|\bdips?\b|lunge|clean|snatch|jerk|thrust|good ?morning|step-?up|push-?up|leg press|hack|rack pull|pulldown|pull-down|swing|carry|floor press|landmine/i;
const ISOLATION =
  /curl|extension|raise|\bfly\b|flye|kickback|shrug|calf|crunch|pullover|pushdown|push-down|face pull|wrist|adduct|abduct|lateral|stretch|twist|\bsit-?up/i;
const SOFT_CATS = new Set(["stretching", "mobility", "yoga", "pilates", "cardio", "rehab"]);

export function isCompoundCatalog(ex: CatalogExercise) {
  if (SOFT_CATS.has(ex.cat) || ex.bp === "cardio") return false;
  return COMPOUND.test(ex.en) && !ISOLATION.test(ex.en);
}

export function metaFromCatalog(ex: CatalogExercise): ExerciseMeta {
  return {
    sourceName: ex.en,
    catalogId: ex.id,
    bodyPart: ex.bp,
    primaryMuscles: [ex.tg],
    secondaryMuscles: ex.sm,
    muscleMap: ex.mm,
    equipment: ex.eq,
    mechanic: isCompoundCatalog(ex) ? "compound" : "isolation",
    images: ex.img ?? [],
  };
}

const norm = (x: string) => x.trim().toLowerCase();

/** Finds catalogue entries for names shown in the app (pt-BR or English). */
export async function resolveCatalogMeta(names: string[]): Promise<Record<string, ExerciseMeta>> {
  if (names.length === 0) return {};
  const all = await loadCatalog();
  const by = new Map<string, CatalogExercise>();
  for (const e of all) {
    by.set(norm(e.en), e);
    by.set(norm(e.n), e);
  }
  const out: Record<string, ExerciseMeta> = {};
  for (const n of names) {
    const e = by.get(norm(n));
    if (e) out[n] = metaFromCatalog(e);
  }
  return out;
}

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Nomes de academia que não aparecem no catálogo. Chave e valor sem acento.
// Ex.: "cadeira adutora" → "aducao quadril" (acha "adução de quadril sentado na máquina").
const APELIDOS_ACADEMIA: [string, string][] = [
  ["cadeira adutora", "aducao quadril"],
  ["adutora", "aducao quadril"],
  ["cadeira abdutora", "abducao quadril"],
  ["abdutora", "abducao quadril"],
  ["puxador", "puxada"],
];

/** Troca nomes de academia por termos do catálogo (já sem acento). */
export function expandirApelidos(consulta: string): string {
  let q = fold(consulta);
  for (const [de, para] of APELIDOS_ACADEMIA) {
    if (q.includes(de)) q = q.split(de).join(para);
  }
  return q;
}

/** Accent-insensitive search over pt-BR and English names. */
export function searchCatalog(
  all: CatalogExercise[],
  query: string,
  limit = 200,
): CatalogExercise[] {
  const words = expandirApelidos(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const hits: { e: CatalogExercise; score: number }[] = [];
  for (const e of all) {
    const hay = fold(e.n) + " | " + fold(e.en);
    if (!words.every((w) => hay.includes(w))) continue;
    // prefer: photo, shorter name, starts with the query
    const score = (e.img ? 0 : 50) + e.n.length + (fold(e.n).startsWith(words[0]) ? -30 : 0);
    hits.push({ e, score });
  }
  return hits
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((h) => h.e);
}
