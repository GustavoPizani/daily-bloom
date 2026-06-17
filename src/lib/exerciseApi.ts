// In dev, requests go through Vite proxy (avoids CORS); in prod, call API directly.
const BASE = import.meta.env.DEV
  ? "/api/exercisedb"
  : "https://exercisedb.p.rapidapi.com";

const KEY = import.meta.env.VITE_RAPIDAPI_KEY as string;

const HEADERS: Record<string, string> = import.meta.env.DEV
  ? {} // proxy adds auth headers
  : {
      "X-RapidAPI-Key": KEY,
      "X-RapidAPI-Host": "exercisedb.p.rapidapi.com",
    };

// ─── types ────────────────────────────────────────────────────────────────────

export type ApiExercise = {
  id: string;
  name: string;
  gifUrl: string;
  bodyPart: string;
  equipment: string;
  target: string;
  secondaryMuscles: string[];
};

// ─── body part map (EN → PT) ──────────────────────────────────────────────────

export const BODY_PART_MAP: Record<string, { label: string; color: string }> = {
  chest:       { label: "Peito",      color: "#1e3a5f" },
  back:        { label: "Costas",     color: "#1a2f4a" },
  "upper legs":{ label: "Pernas",     color: "#1e3050" },
  "lower legs":{ label: "Panturrilha",color: "#162a44" },
  shoulders:   { label: "Ombros",     color: "#1c3352" },
  "upper arms":{ label: "Braços",     color: "#162b44" },
  "lower arms":{ label: "Antebraço",  color: "#152638" },
  waist:       { label: "Core",       color: "#152638" },
  cardio:      { label: "Cardio",     color: "#1a2c3e" },
  neck:        { label: "Pescoço",    color: "#16253a" },
};

export const ORDERED_BODY_PARTS = [
  "chest",
  "back",
  "upper legs",
  "lower legs",
  "shoulders",
  "upper arms",
  "lower arms",
  "waist",
  "cardio",
];

// ─── session cache ────────────────────────────────────────────────────────────

const cache = new Map<string, ApiExercise[]>();

function cacheKey(bp: string) {
  return `exdb:${bp}`;
}

function fromSessionStorage(bp: string): ApiExercise[] | null {
  try {
    const raw = sessionStorage.getItem(cacheKey(bp));
    return raw ? (JSON.parse(raw) as ApiExercise[]) : null;
  } catch {
    return null;
  }
}

function toSessionStorage(bp: string, data: ApiExercise[]) {
  try {
    sessionStorage.setItem(cacheKey(bp), JSON.stringify(data));
  } catch {
    // quota exceeded — ignore
  }
}

// ─── api calls ────────────────────────────────────────────────────────────────

async function get<T>(path: string): Promise<T> {
  const resp = await fetch(`${BASE}${path}`, { headers: HEADERS });
  if (!resp.ok) throw new Error(`ExerciseDB ${resp.status}: ${resp.statusText}`);
  return resp.json() as Promise<T>;
}

export async function fetchByBodyPart(bodyPart: string): Promise<ApiExercise[]> {
  // memory cache
  if (cache.has(bodyPart)) return cache.get(bodyPart)!;

  // session storage cache
  const stored = fromSessionStorage(bodyPart);
  if (stored) {
    cache.set(bodyPart, stored);
    return stored;
  }

  const data = await get<ApiExercise[]>(
    `/exercises/bodyPart/${encodeURIComponent(bodyPart)}?limit=100&offset=0`,
  );

  cache.set(bodyPart, data);
  toSessionStorage(bodyPart, data);
  return data;
}

export async function searchByName(name: string): Promise<ApiExercise[]> {
  if (name.trim().length < 2) return [];
  return get<ApiExercise[]>(
    `/exercises/name/${encodeURIComponent(name.trim())}?limit=30&offset=0`,
  );
}

export function isApiConfigured(): boolean {
  return Boolean(KEY && KEY.length > 10);
}
