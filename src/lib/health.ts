// Apple Health import through an iOS Shortcut (see supabase/migrations/0002_health_import.sql).
//
// Flow: at the end of a workout the app opens the Shortcut with the workout's exact window
// (start/end) and id. The Shortcut reads Heart Rate and Active Energy samples for that
// window from Apple Health — whatever the watch app (QCY, Apple Watch…) wrote there — and
// posts the stats to public.import_health with the user's personal token. When the user
// comes back to the app, it picks the import up from public.health_imports.

import { supabase } from "./supabaseClient";
import type { UserProfile } from "./store";

export const SHORTCUT_NAME = "Reset Treino";

export function makeToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** The user's import token, created on first use. */
export async function getOrCreateHealthToken(userId: string): Promise<string> {
  const { data, error } = await supabase.from("health_tokens").select("token").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (data?.token) return data.token as string;
  const token = makeToken();
  const { error: insErr } = await supabase.from("health_tokens").insert({ user_id: userId, token });
  if (insErr) throw new Error(insErr.message);
  return token;
}

export async function rotateHealthToken(userId: string): Promise<string> {
  const token = makeToken();
  const { error } = await supabase.from("health_tokens").upsert({ user_id: userId, token });
  if (error) throw new Error(error.message);
  return token;
}

/** Opens the iOS Shortcut for one workout window. */
export function shortcutUrl(session: { id: string; startedAt: string; endedAt: string }): string {
  const input = JSON.stringify({ session: session.id, start: session.startedAt, end: session.endedAt });
  return `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT_NAME)}&input=text&text=${encodeURIComponent(input)}`;
}

export type HealthStats = {
  hrAvg: number | null;
  hrMax: number | null;
  hrMin: number | null;
  hrCount: number;
  kcal: number | null; // active energy recorded in the window
  kcalCount: number;
};

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : parseFloat(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

export function parsePayload(p: Record<string, unknown>): HealthStats {
  const hrCount = num(p.hr_count) ?? 0;
  const kcalCount = num(p.kcal_count) ?? 0;
  return {
    hrAvg: hrCount > 0 ? num(p.hr_avg) : null,
    hrMax: hrCount > 0 ? num(p.hr_max) : null,
    hrMin: hrCount > 0 ? num(p.hr_min) : null,
    hrCount,
    kcal: kcalCount > 0 ? num(p.kcal_sum) : null,
    kcalCount,
  };
}

/** The latest import the Shortcut sent for this workout, if any. */
export async function fetchHealthImport(sessionId: string): Promise<HealthStats | null> {
  const { data, error } = await supabase
    .from("health_imports")
    .select("payload, created_at")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return parsePayload((data.payload ?? {}) as Record<string, unknown>);
}

/**
 * Energy from average heart rate (Keytel et al., 2005, J Sports Sci 23:289–297), for when the
 * watch records heart rate but not active energy per minute. Needs weight, age and sex.
 */
export function keytelKcal(hrAvg: number, minutes: number, kg: number, profile: UserProfile): number | null {
  const age = profile.age;
  if (!age || !profile.sex || !(hrAvg > 0) || !(minutes > 0)) return null;
  const perMin =
    profile.sex === "feminino"
      ? (-20.4022 + 0.4472 * hrAvg - 0.1263 * kg + 0.074 * age) / 4.184
      : (-55.0969 + 0.6309 * hrAvg + 0.1988 * kg + 0.2017 * age) / 4.184;
  return perMin > 0 ? Math.round(perMin * minutes) : null;
}

export type KcalSource = "relogio" | "fc" | "estimativa";

export const KCAL_SOURCE_LABEL: Record<KcalSource, string> = {
  relogio: "medido pelo relógio",
  fc: "calculado pela frequência cardíaca",
  estimativa: "estimado pela intensidade",
};

/** Best energy figure for a workout: watch energy › heart-rate formula › questionnaire. */
export function bestKcal(
  stats: HealthStats | null,
  minutes: number,
  kg: number,
  profile: UserProfile,
  fallbackKcal: number,
): { kcal: number; source: KcalSource } {
  // Watches often write active energy in a few big chunks; ignore an implausibly tiny total.
  if (stats?.kcal && stats.kcal >= minutes * 0.8) return { kcal: Math.round(stats.kcal), source: "relogio" };
  if (stats?.hrAvg) {
    const k = keytelKcal(stats.hrAvg, minutes, kg, profile);
    if (k) return { kcal: k, source: "fc" };
  }
  return { kcal: fallbackKcal, source: "estimativa" };
}
