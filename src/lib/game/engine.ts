// The game engine: turns the logged history into XP, streaks, weekly challenges and
// achievements. Everything here is a pure function of the store data — nothing is
// stored, so editing or deleting a log immediately re-scores the hero.

import type {
  Habit,
  Meal,
  MedicationEntry,
  MorningItem,
  MorningLog,
  Targets,
  Todo,
  WorkoutEntry,
} from "@/lib/store";
import { type AttrId, levelFromXp } from "./levels";

export type GameInput = {
  todos: Todo[];
  todoHistory: Record<string, Record<string, boolean>>;
  habits: Habit[];
  morningChecklist: MorningItem[];
  morning: Record<string, MorningLog>;
  meals: Meal[];
  water: Record<string, number>;
  fastFood: string[];
  workouts: WorkoutEntry[];
  weightLog: Record<string, number>;
  medications: MedicationEntry[];
  medicationLog: Record<string, Record<string, boolean[]>>;
  weeklyPlan: Record<string, boolean>;
  income: Record<string, { income: number; saved: number }>;
  targets: Targets;
  calorieGoal: number;
};

// ── XP table ───────────────────────────────────────────────────────────────────

export const XP = {
  todo: 25,
  habit: 20,
  morningItem: 10,
  morningAll: 20,
  wakeOnTime: 15,
  sleepOnTime: 15,
  water: 20,
  meal: 5,
  mealMaxPerDay: 4,
  calories: 15,
  workoutDay: 40,
  set: 4,
  weight: 10,
  medDose: 5,
  weeklyPlan: 50,
  savings: 150,
} as const;

/** A day counts towards the streak once it earns this much XP. */
export const DAY_GOAL = 100;

// ── dates (same UTC "YYYY-MM-DD" keys the store uses) ───────────────────────────

export const addDays = (key: string, n: number) => {
  const d = new Date(key + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const todayKeyUTC = () => new Date().toISOString().slice(0, 10);
/** Sunday that starts the week containing `key`. */
export const weekStartOf = (key: string) => {
  const d = new Date(key + "T00:00:00Z");
  return addDays(key, -d.getUTCDay());
};
export const weekDays = (start: string) => Array.from({ length: 7 }, (_, i) => addDays(start, i));

const minutes = (hhmm?: string) => {
  if (!hhmm || !/^\d{1,2}:\d{2}/.test(hhmm)) return null;
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
/** Bedtimes after midnight are later than any evening time. */
const bedMinutes = (hhmm?: string) => {
  const m = minutes(hhmm);
  if (m === null) return null;
  return m < 12 * 60 ? m + 24 * 60 : m;
};

// ── per-day scoring ────────────────────────────────────────────────────────────

export type DayXp = { date: string; total: number; by: Record<AttrId, number> };

const emptyBy = (): Record<AttrId, number> => ({ str: 0, vit: 0, int: 0, dis: 0 });

export function scoreDays(g: GameInput): Map<string, DayXp> {
  const days = new Map<string, DayXp>();
  const add = (date: string, attr: AttrId, xp: number) => {
    if (!date || xp <= 0) return;
    let d = days.get(date);
    if (!d) days.set(date, (d = { date, total: 0, by: emptyBy() }));
    d.by[attr] += xp;
    d.total += xp;
  };

  for (const [date, done] of Object.entries(g.todoHistory ?? {})) {
    add(date, "int", Object.values(done).filter(Boolean).length * XP.todo);
  }

  for (const h of g.habits) {
    for (const [date, ok] of Object.entries(h.history)) if (ok) add(date, "dis", XP.habit);
  }

  const activeMorning = g.morningChecklist.filter((m) => !m.paused).length;
  for (const [date, log] of Object.entries(g.morning)) {
    const checked = Object.values(log.checks ?? {}).filter(Boolean).length;
    add(date, "int", checked * XP.morningItem);
    if (activeMorning > 0 && checked >= activeMorning) add(date, "int", XP.morningAll);
    const wake = minutes(log.wake);
    const wakeBy = minutes(g.targets.wakeBy);
    if (wake !== null && wakeBy !== null && wake <= wakeBy) add(date, "dis", XP.wakeOnTime);
    const bed = bedMinutes(log.sleep);
    const bedBy = bedMinutes(g.targets.sleepBy);
    if (bed !== null && bedBy !== null && bed <= bedBy) add(date, "dis", XP.sleepOnTime);
  }

  for (const [date, liters] of Object.entries(g.water)) {
    if (liters >= g.targets.waterLiters) add(date, "vit", XP.water);
  }

  const mealsByDay = new Map<string, Meal[]>();
  for (const m of g.meals) mealsByDay.set(m.date, [...(mealsByDay.get(m.date) ?? []), m]);
  for (const [date, list] of mealsByDay) {
    add(date, "vit", Math.min(list.length, XP.mealMaxPerDay) * XP.meal);
    const kcal = list.reduce((s, m) => s + m.calories, 0);
    if (g.calorieGoal > 0 && kcal <= g.calorieGoal && kcal >= g.calorieGoal * 0.6)
      add(date, "vit", XP.calories);
  }

  const workoutDays = new Set<string>();
  for (const w of g.workouts) {
    workoutDays.add(w.date);
    add(w.date, "str", w.sets * XP.set);
  }
  for (const date of workoutDays) add(date, "str", XP.workoutDay);

  for (const date of Object.keys(g.weightLog)) add(date, "vit", XP.weight);

  for (const [date, perMed] of Object.entries(g.medicationLog)) {
    const doses = Object.values(perMed).reduce((s, arr) => s + arr.filter(Boolean).length, 0);
    add(date, "vit", doses * XP.medDose);
  }

  for (const [date, done] of Object.entries(g.weeklyPlan))
    if (done) add(date, "dis", XP.weeklyPlan);

  return days;
}

/** Monthly savings goal hits — not tied to a day, so they don't feed the streak. */
function savingsBonus(g: GameInput): number {
  let xp = 0;
  for (const { income, saved } of Object.values(g.income)) {
    if (income > 0 && saved >= (income * g.targets.incomeSavePct) / 100) xp += XP.savings;
  }
  return xp;
}

// ── streaks ────────────────────────────────────────────────────────────────────

export type Streak = { current: number; best: number; todayCleared: boolean; todayXp: number };

export function streakOf(days: Map<string, DayXp>, today = todayKeyUTC()): Streak {
  const cleared = (k: string) => (days.get(k)?.total ?? 0) >= DAY_GOAL;
  const todayCleared = cleared(today);
  let current = 0;
  let k = todayCleared ? today : addDays(today, -1);
  while (cleared(k)) {
    current++;
    k = addDays(k, -1);
  }
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const key of [...days.keys()].sort()) {
    if (!cleared(key)) continue;
    run = prev && addDays(prev, 1) === key ? run + 1 : 1;
    best = Math.max(best, run);
    prev = key;
  }
  return {
    current,
    best: Math.max(best, current),
    todayCleared,
    todayXp: days.get(today)?.total ?? 0,
  };
}

// ── weekly challenges ──────────────────────────────────────────────────────────

export type ChallengeDef = {
  id: string;
  icon: string;
  title: (t: number) => string;
  target: (g: GameInput) => number;
  measure: (g: GameInput, week: string[], days: Map<string, DayXp>) => number;
  xp: number;
};

const countDays = (week: string[], pred: (d: string) => boolean) => week.filter(pred).length;

export const CHALLENGES: ChallengeDef[] = [
  {
    id: "train",
    icon: "⚔️",
    title: (t) => `Treine ${t} dias na semana`,
    target: (g) => Math.max(1, g.targets.trainPerWeek),
    measure: (g, week) => countDays(week, (d) => g.workouts.some((w) => w.date === d)),
    xp: 200,
  },
  {
    id: "water",
    icon: "💧",
    title: (t) => `Bata a meta de água ${t} dias`,
    target: () => 5,
    measure: (g, week) => countDays(week, (d) => (g.water[d] ?? 0) >= g.targets.waterLiters),
    xp: 150,
  },
  {
    id: "morning",
    icon: "🌅",
    title: (t) => `Rotina da manhã completa ${t} dias`,
    target: () => 4,
    measure: (g, week) => {
      const n = g.morningChecklist.filter((m) => !m.paused).length;
      return n === 0
        ? 0
        : countDays(
            week,
            (d) => Object.values(g.morning[d]?.checks ?? {}).filter(Boolean).length >= n,
          );
    },
    xp: 175,
  },
  {
    id: "habits",
    icon: "🛡️",
    title: (t) => `Todos os hábitos mantidos ${t} dias`,
    target: () => 5,
    measure: (g, week) => {
      const hs = g.habits.filter((h) => !h.paused);
      return hs.length === 0 ? 0 : countDays(week, (d) => hs.every((h) => h.history[d] === true));
    },
    xp: 175,
  },
  {
    id: "meals",
    icon: "🍱",
    title: (t) => `Registre refeições em ${t} dias`,
    target: () => 6,
    measure: (g, week) => countDays(week, (d) => g.meals.some((m) => m.date === d)),
    xp: 125,
  },
  {
    id: "sleep",
    icon: "🌙",
    title: (t) => `Durma no horário ${t} noites`,
    target: () => 4,
    measure: (g, week) =>
      countDays(week, (d) => {
        const bed = bedMinutes(g.morning[d]?.sleep);
        const by = bedMinutes(g.targets.sleepBy);
        return bed !== null && by !== null && bed <= by;
      }),
    xp: 150,
  },
  {
    id: "sets",
    icon: "🔥",
    title: (t) => `Complete ${t} séries de treino`,
    target: (g) => Math.max(20, g.targets.trainPerWeek * 15),
    measure: (g, week) =>
      g.workouts.filter((w) => week.includes(w.date)).reduce((s, w) => s + w.sets, 0),
    xp: 200,
  },
  {
    id: "focus",
    icon: "🎯",
    title: (t) => `Bata a meta diária de XP ${t} dias`,
    target: () => 5,
    measure: (_g, week, days) => countDays(week, (d) => (days.get(d)?.total ?? 0) >= DAY_GOAL),
    xp: 250,
  },
];

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** Three challenges per week, picked deterministically from the week's start date. */
export function challengesForWeek(weekStart: string): ChallengeDef[] {
  const pool = [...CHALLENGES];
  const picked: ChallengeDef[] = [];
  let seed = hash(weekStart);
  // "focus" is always on the board — it is the one that ties everything together.
  picked.push(
    pool.splice(
      pool.findIndex((c) => c.id === "focus"),
      1,
    )[0],
  );
  while (picked.length < 3) {
    seed = hash(String(seed));
    picked.push(pool.splice(seed % pool.length, 1)[0]);
  }
  return picked;
}

export type ChallengeState = {
  def: ChallengeDef;
  title: string;
  progress: number;
  target: number;
  done: boolean;
};

export function weekChallenges(
  g: GameInput,
  days: Map<string, DayXp>,
  weekStart: string,
): ChallengeState[] {
  const week = weekDays(weekStart);
  return challengesForWeek(weekStart).map((def) => {
    const target = def.target(g);
    const progress = def.measure(g, week, days);
    return {
      def,
      title: def.title(target),
      progress: Math.min(progress, target),
      target,
      done: progress >= target,
    };
  });
}

// ── achievements ───────────────────────────────────────────────────────────────

export type Stats = {
  workoutDays: number;
  totalSets: number;
  volumeKg: number;
  bestStreak: number;
  waterDays: number;
  morningFullDays: number;
  habitDaysKept: number;
  challengesDone: number;
  level: number;
};

export type AchievementDef = {
  id: string;
  icon: string;
  name: string;
  desc: string;
  xp: number;
  test: (s: Stats) => boolean;
};

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "first-blood",
    icon: "🗡️",
    name: "Primeiro Golpe",
    desc: "Complete seu primeiro treino",
    xp: 50,
    test: (s) => s.workoutDays >= 1,
  },
  {
    id: "streak-3",
    icon: "🔥",
    name: "Chama Acesa",
    desc: "Sequência de 3 dias",
    xp: 75,
    test: (s) => s.bestStreak >= 3,
  },
  {
    id: "streak-7",
    icon: "🌋",
    name: "Semana de Fogo",
    desc: "Sequência de 7 dias",
    xp: 150,
    test: (s) => s.bestStreak >= 7,
  },
  {
    id: "streak-21",
    icon: "⚡",
    name: "Despertar",
    desc: "Sequência de 21 dias",
    xp: 300,
    test: (s) => s.bestStreak >= 21,
  },
  {
    id: "streak-66",
    icon: "🐉",
    name: "Hábito Forjado",
    desc: "66 dias seguidos — o hábito é seu",
    xp: 1000,
    test: (s) => s.bestStreak >= 66,
  },
  {
    id: "iron-10",
    icon: "🏋️",
    name: "Ferro I",
    desc: "10 dias de treino",
    xp: 100,
    test: (s) => s.workoutDays >= 10,
  },
  {
    id: "iron-50",
    icon: "🏋️",
    name: "Ferro II",
    desc: "50 dias de treino",
    xp: 400,
    test: (s) => s.workoutDays >= 50,
  },
  {
    id: "iron-100",
    icon: "🏆",
    name: "Ferro III",
    desc: "100 dias de treino",
    xp: 800,
    test: (s) => s.workoutDays >= 100,
  },
  {
    id: "sets-500",
    icon: "💥",
    name: "Quinhentas",
    desc: "500 séries no total",
    xp: 300,
    test: (s) => s.totalSets >= 500,
  },
  {
    id: "ton-10",
    icon: "🪨",
    name: "Dez Toneladas",
    desc: "10.000 kg de volume total",
    xp: 200,
    test: (s) => s.volumeKg >= 10_000,
  },
  {
    id: "ton-100",
    icon: "⛰️",
    name: "Montanha",
    desc: "100.000 kg de volume total",
    xp: 600,
    test: (s) => s.volumeKg >= 100_000,
  },
  {
    id: "water-30",
    icon: "🌊",
    name: "Fonte Viva",
    desc: "Meta de água em 30 dias",
    xp: 250,
    test: (s) => s.waterDays >= 30,
  },
  {
    id: "dawn-20",
    icon: "🌅",
    name: "Filho do Amanhecer",
    desc: "Manhã completa em 20 dias",
    xp: 250,
    test: (s) => s.morningFullDays >= 20,
  },
  {
    id: "shield-30",
    icon: "🛡️",
    name: "Muralha",
    desc: "30 dias com todos os hábitos",
    xp: 300,
    test: (s) => s.habitDaysKept >= 30,
  },
  {
    id: "quest-5",
    icon: "📜",
    name: "Caçador de Missões",
    desc: "Complete 5 desafios semanais",
    xp: 250,
    test: (s) => s.challengesDone >= 5,
  },
  {
    id: "lv-10",
    icon: "⭐",
    name: "Nível 10",
    desc: "Alcance o nível 10",
    xp: 0,
    test: (s) => s.level >= 10,
  },
  {
    id: "lv-25",
    icon: "🌟",
    name: "Nível 25",
    desc: "Alcance o nível 25",
    xp: 0,
    test: (s) => s.level >= 25,
  },
  {
    id: "lv-50",
    icon: "👑",
    name: "Nível 50",
    desc: "Alcance o nível 50",
    xp: 0,
    test: (s) => s.level >= 50,
  },
];

// ── the whole picture ──────────────────────────────────────────────────────────

export type GameState = {
  days: Map<string, DayXp>;
  totalXp: number;
  attrXp: Record<AttrId, number>;
  streak: Streak;
  thisWeek: ChallengeState[];
  stats: Stats;
  unlocked: Set<string>;
};

export function computeGame(g: GameInput, today = todayKeyUTC()): GameState {
  const days = scoreDays(g);
  const streak = streakOf(days, today);

  const attrXp = emptyBy();
  let dayXp = 0;
  for (const d of days.values()) {
    dayXp += d.total;
    (Object.keys(attrXp) as AttrId[]).forEach((a) => (attrXp[a] += d.by[a]));
  }
  const savings = savingsBonus(g);
  attrXp.dis += savings;

  // Weekly challenges for every week that has any activity, up to this one.
  let challengeXp = 0;
  let challengesDone = 0;
  const weeks = new Set([...days.keys()].map(weekStartOf));
  weeks.add(weekStartOf(today));
  let thisWeek: ChallengeState[] = [];
  for (const ws of weeks) {
    if (ws > today) continue;
    const states = weekChallenges(g, days, ws);
    if (ws === weekStartOf(today)) thisWeek = states;
    for (const c of states)
      if (c.done) {
        challengeXp += c.def.xp;
        challengesDone++;
      }
  }

  const baseXp = dayXp + savings + challengeXp;
  const activeHabits = g.habits.filter((h) => !h.paused);
  const activeMorning = g.morningChecklist.filter((m) => !m.paused).length;
  const stats: Stats = {
    workoutDays: new Set(g.workouts.map((w) => w.date)).size,
    totalSets: g.workouts.reduce((s, w) => s + w.sets, 0),
    volumeKg: Math.round(g.workouts.reduce((s, w) => s + volumeOf(w), 0)),
    bestStreak: streak.best,
    waterDays: Object.values(g.water).filter((l) => l >= g.targets.waterLiters).length,
    morningFullDays:
      activeMorning === 0
        ? 0
        : Object.values(g.morning).filter(
            (l) => Object.values(l.checks ?? {}).filter(Boolean).length >= activeMorning,
          ).length,
    habitDaysKept:
      activeHabits.length === 0
        ? 0
        : [...new Set(activeHabits.flatMap((h) => Object.keys(h.history)))].filter((d) =>
            activeHabits.every((h) => h.history[d] === true),
          ).length,
    challengesDone,
    level: levelFromXp(baseXp),
  };

  const unlocked = new Set<string>();
  let achXp = 0;
  for (const a of ACHIEVEMENTS)
    if (a.test(stats)) {
      unlocked.add(a.id);
      achXp += a.xp;
    }

  return { days, totalXp: baseXp + achXp, attrXp, streak, thisWeek, stats, unlocked };
}

export function volumeOf(w: WorkoutEntry): number {
  if (w.setsDetail?.length) return w.setsDetail.reduce((s, x) => s + x.reps * x.load, 0);
  return w.sets * w.reps * w.load;
}
