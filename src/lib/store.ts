import { create } from "zustand";
import { persist } from "zustand/middleware";
import { supabase } from "./supabaseClient";

export type Todo = {
  id: string;
  title: string;
  description?: string;
  done: boolean;
  paused: boolean;
};

export type Habit = {
  id: string;
  title: string;
  paused: boolean;
  history: Record<string, boolean>; // date -> done
};

export type MorningItem = {
  id: string;
  title: string;
  paused: boolean;
};

export type FoodRule = {
  id: string;
  title: string;
  paused: boolean;
};

export type Meal = {
  id: string;
  date: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type WorkoutEntry = {
  id: string;
  date: string;
  exercise: string;
  sets: number;
  reps: number;
  load: number;
};

export type ExerciseConfig = {
  targetSets: number;
  targetReps: number;
  restSeconds: number;
};

export type WorkoutTemplate = {
  id: string;
  name: string;
  exercises: string[]; // exercise names in order
  configs?: Record<string, ExerciseConfig>;
};

export type MedicationEntry = {
  id: string;
  name: string;
  dosage: string;
  timesPerDay: number;
};

export type BioimpedanceReading = {
  id: string;
  date: string;
  weight: number;
  muscleKg: number;
  fatPct: number;
  fatKg: number;
  waterPct?: number;
  visceralFat?: number;
  bmr?: number;
  bmi?: number;
  notes?: string;
};

export type MorningLog = {
  date: string;
  sleep?: string;
  wake?: string;
  checks: Record<string, boolean>;
};

export type Targets = {
  incomeSavePct: number;
  sleepBy: string;
  wakeBy: string;
  waterLiters: number;
  fastFoodEveryNDays: number;
  trainPerWeek: number;
  goals6m: string;
  goals2y: string;
  goals5y: string;
};

export type UserProfile = {
  age?: number;
  heightCm?: number;
  sex?: "masculino" | "feminino";
  weight?: number; // fallback if no weightLog
};

export type User = { id: string; email: string; forcePasswordChange: boolean };

type SupabaseAuthUser = { id: string; email?: string | null; user_metadata?: Record<string, unknown> };

function toUser(u: SupabaseAuthUser, fallbackEmail: string): User {
  return {
    id: u.id,
    email: u.email ?? fallbackEmail,
    forcePasswordChange: u.user_metadata?.force_password_change === true,
  };
}

type State = {
  user: User | null;
  sessionLoaded: boolean;
  todos: Todo[];
  habits: Habit[];
  morningChecklist: MorningItem[];
  foodRules: FoodRule[];
  meals: Meal[];
  water: Record<string, number>; // date -> liters
  fastFood: string[]; // dates
  workouts: WorkoutEntry[];
  workoutTemplates: WorkoutTemplate[];
  morning: Record<string, MorningLog>;
  weeklyPlan: Record<string, boolean>; // sunday-date -> done
  income: Record<string, { income: number; saved: number }>; // YYYY-MM
  targets: Targets;
  challengeStartDate: string | null; // YYYY-MM-DD
  setChallengeStartDate: (date: string) => void;

  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  logout: () => Promise<void>;

  toggleTodo: (id: string) => void;
  addTodo: (t: Omit<Todo, "id" | "done" | "paused">) => void;
  updateTodo: (id: string, patch: Partial<Todo>) => void;
  removeTodo: (id: string) => void;

  toggleHabit: (id: string, date: string) => void;
  addHabit: (title: string) => void;
  updateHabit: (id: string, patch: Partial<Habit>) => void;
  removeHabit: (id: string) => void;

  toggleMorning: (id: string, date: string) => void;
  setMorningTime: (date: string, key: "sleep" | "wake", value: string) => void;
  addMorningItem: (title: string) => void;
  updateMorningItem: (id: string, patch: Partial<MorningItem>) => void;
  removeMorningItem: (id: string) => void;

  addMeal: (m: Omit<Meal, "id">) => void;
  removeMeal: (id: string) => void;
  addWater: (date: string, liters: number) => void;
  logFastFood: (date: string) => void;

  addFoodRule: (title: string) => void;
  updateFoodRule: (id: string, patch: Partial<FoodRule>) => void;
  removeFoodRule: (id: string) => void;

  addWorkout: (w: Omit<WorkoutEntry, "id">) => void;
  removeWorkout: (id: string) => void;
  exerciseGifCache: Record<string, string>; // exercise name → gifUrl
  cacheExerciseGif: (name: string, gifUrl: string) => void;
  exerciseNameCache: Record<string, string>; // English name → Portuguese name
  cacheExerciseNames: (entries: Record<string, string>) => void;

  addWorkoutTemplate: (name: string, exercises: string[], configs?: Record<string, ExerciseConfig>) => void;
  removeWorkoutTemplate: (id: string) => void;
  updateWorkoutTemplate: (id: string, patch: Partial<Pick<WorkoutTemplate, "name" | "exercises" | "configs">>) => void;
  duplicateWorkoutTemplate: (id: string) => void;

  // health
  weightLog: Record<string, number>;
  medications: MedicationEntry[];
  medicationLog: Record<string, Record<string, boolean[]>>;
  bioimpedanceHistory: BioimpedanceReading[];
  calorieGoal: number;

  logWeight: (date: string, kg: number) => void;
  toggleMedDose: (date: string, medId: string, doseIdx: number) => void;
  addMedication: (m: Omit<MedicationEntry, "id">) => void;
  removeMedication: (id: string) => void;
  addBioReading: (r: Omit<BioimpedanceReading, "id">) => void;
  removeBioReading: (id: string) => void;
  setCalorieGoal: (kcal: number) => void;

  setWeeklyPlan: (sundayDate: string, done: boolean) => void;
  setIncome: (ym: string, income: number, saved: number) => void;

  updateTargets: (t: Partial<Targets>) => void;

  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
};

const uid = () => Math.random().toString(36).slice(2, 10);

const defaultTodos: Todo[] = [
  { id: uid(), title: "1h estudando habilidade nova", description: "Ex.: Vendas / Programação", done: false, paused: false },
  { id: uid(), title: "1h priorizando uma área específica da vida", done: false, paused: false },
  { id: uid(), title: "Guardar 20% da renda do mês", description: "Acompanhamento financeiro", done: false, paused: false },
];

const defaultHabits: Habit[] = [
  { id: uid(), title: "Nada de álcool", paused: false, history: {} },
  { id: uid(), title: "Nada de balada", paused: false, history: {} },
];

const defaultMorning: MorningItem[] = [
  { id: uid(), title: "Oração de gratidão ao acordar", paused: false },
  { id: uid(), title: "Meditar por 5 minutos", paused: false },
  { id: uid(), title: "Planejar o dia antes de trabalhar", paused: false },
  { id: uid(), title: "Ler 5 páginas de um livro", paused: false },
];

const defaultFoodRules: FoodRule[] = [
  { id: uid(), title: "Só comida de verdade (carne, carbo, vegetais)", paused: false },
];

const defaultTargets: Targets = {
  incomeSavePct: 20,
  sleepBy: "23:00",
  wakeBy: "06:00",
  waterLiters: 3,
  fastFoodEveryNDays: 15,
  trainPerWeek: 5,
  goals6m: "",
  goals2y: "",
  goals5y: "",
};

export const useStore = create<State>()(
  persist(
    (set) => ({
      user: null,
      sessionLoaded: false,
      todos: defaultTodos,
      habits: defaultHabits,
      morningChecklist: defaultMorning,
      foodRules: defaultFoodRules,
      meals: [],
      water: {},
      fastFood: [],
      workouts: [],
      workoutTemplates: [],
      exerciseGifCache: {},
      exerciseNameCache: {},
      morning: {},
      weeklyPlan: {},
      income: {},
      targets: defaultTargets,
      challengeStartDate: null,
      setChallengeStartDate: (date) => set({ challengeStartDate: date }),
      weightLog: {},
      medications: [],
      medicationLog: {},
      bioimpedanceHistory: [],
      calorieGoal: 2000,
      profile: {},

      login: async (email, password) => {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw new Error(error.message);
        const u = data.user;
        if (!u) throw new Error("Não foi possível entrar.");
        cloudReady = false;
        set({ user: toUser(u, email) });
        await pullCloudState(u.id);
      },
      signup: async (email, password) => {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw new Error(error.message);
        const u = data.user;
        if (!u || !data.session) return { needsConfirmation: true };
        cloudReady = false;
        set({ user: toUser(u, email) });
        await pullCloudState(u.id);
        return { needsConfirmation: false };
      },
      logout: async () => {
        await supabase.auth.signOut();
        cloudReady = false;
        set({ user: null });
      },

      toggleTodo: (id) =>
        set((s) => ({ todos: s.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) })),
      addTodo: (t) =>
        set((s) => ({ todos: [...s.todos, { ...t, id: uid(), done: false, paused: false }] })),
      updateTodo: (id, patch) =>
        set((s) => ({ todos: s.todos.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
      removeTodo: (id) => set((s) => ({ todos: s.todos.filter((t) => t.id !== id) })),

      toggleHabit: (id, date) =>
        set((s) => ({
          habits: s.habits.map((h) =>
            h.id === id ? { ...h, history: { ...h.history, [date]: !h.history[date] } } : h,
          ),
        })),
      addHabit: (title) =>
        set((s) => ({ habits: [...s.habits, { id: uid(), title, paused: false, history: {} }] })),
      updateHabit: (id, patch) =>
        set((s) => ({ habits: s.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)) })),
      removeHabit: (id) => set((s) => ({ habits: s.habits.filter((h) => h.id !== id) })),

      toggleMorning: (id, date) =>
        set((s) => {
          const log = s.morning[date] ?? { date, checks: {} };
          return {
            morning: {
              ...s.morning,
              [date]: { ...log, checks: { ...log.checks, [id]: !log.checks[id] } },
            },
          };
        }),
      setMorningTime: (date, key, value) =>
        set((s) => {
          const log = s.morning[date] ?? { date, checks: {} };
          return { morning: { ...s.morning, [date]: { ...log, [key]: value } } };
        }),
      addMorningItem: (title) =>
        set((s) => ({ morningChecklist: [...s.morningChecklist, { id: uid(), title, paused: false }] })),
      updateMorningItem: (id, patch) =>
        set((s) => ({
          morningChecklist: s.morningChecklist.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        })),
      removeMorningItem: (id) =>
        set((s) => ({ morningChecklist: s.morningChecklist.filter((m) => m.id !== id) })),

      addMeal: (m) => set((s) => ({ meals: [...s.meals, { ...m, id: uid() }] })),
      removeMeal: (id) => set((s) => ({ meals: s.meals.filter((m) => m.id !== id) })),
      addWater: (date, liters) =>
        set((s) => ({ water: { ...s.water, [date]: Math.max(0, (s.water[date] ?? 0) + liters) } })),
      logFastFood: (date) => set((s) => ({ fastFood: [...s.fastFood, date] })),

      addFoodRule: (title) =>
        set((s) => ({ foodRules: [...s.foodRules, { id: uid(), title, paused: false }] })),
      updateFoodRule: (id, patch) =>
        set((s) => ({ foodRules: s.foodRules.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
      removeFoodRule: (id) => set((s) => ({ foodRules: s.foodRules.filter((r) => r.id !== id) })),

      addWorkout: (w) => set((s) => ({ workouts: [...s.workouts, { ...w, id: uid() }] })),
      removeWorkout: (id) => set((s) => ({ workouts: s.workouts.filter((w) => w.id !== id) })),
      cacheExerciseGif: (name, gifUrl) =>
        set((s) => ({ exerciseGifCache: { ...s.exerciseGifCache, [name]: gifUrl } })),
      cacheExerciseNames: (entries) =>
        set((s) => ({ exerciseNameCache: { ...s.exerciseNameCache, ...entries } })),

      addWorkoutTemplate: (name, exercises, configs) =>
        set((s) => ({ workoutTemplates: [...s.workoutTemplates, { id: uid(), name, exercises, configs }] })),
      removeWorkoutTemplate: (id) =>
        set((s) => ({ workoutTemplates: s.workoutTemplates.filter((t) => t.id !== id) })),
      updateWorkoutTemplate: (id, patch) =>
        set((s) => ({
          workoutTemplates: s.workoutTemplates.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        })),
      duplicateWorkoutTemplate: (id) =>
        set((s) => {
          const tpl = s.workoutTemplates.find((t) => t.id === id);
          if (!tpl) return s;
          return {
            workoutTemplates: [
              ...s.workoutTemplates,
              { ...tpl, id: uid(), name: `${tpl.name} (cópia)` },
            ],
          };
        }),

      logWeight: (date, kg) =>
        set((s) => ({ weightLog: { ...s.weightLog, [date]: kg } })),
      toggleMedDose: (date, medId, doseIdx) =>
        set((s) => {
          const dayLog = s.medicationLog[date] ?? {};
          const doses = dayLog[medId] ?? Array(s.medications.find((m) => m.id === medId)?.timesPerDay ?? 1).fill(false);
          const next = [...doses];
          next[doseIdx] = !next[doseIdx];
          return { medicationLog: { ...s.medicationLog, [date]: { ...dayLog, [medId]: next } } };
        }),
      addMedication: (m) =>
        set((s) => ({ medications: [...s.medications, { ...m, id: uid() }] })),
      removeMedication: (id) =>
        set((s) => ({ medications: s.medications.filter((m) => m.id !== id) })),
      addBioReading: (r) =>
        set((s) => ({
          bioimpedanceHistory: [...s.bioimpedanceHistory, { ...r, id: uid() }],
          ...(r.bmr ? { calorieGoal: r.bmr } : {}),
        })),
      removeBioReading: (id) =>
        set((s) => ({ bioimpedanceHistory: s.bioimpedanceHistory.filter((r) => r.id !== id) })),
      setCalorieGoal: (kcal) => set({ calorieGoal: kcal }),

      setWeeklyPlan: (sundayDate, done) =>
        set((s) => ({ weeklyPlan: { ...s.weeklyPlan, [sundayDate]: done } })),
      setIncome: (ym, income, saved) =>
        set((s) => ({ income: { ...s.income, [ym]: { income, saved } } })),

      updateTargets: (t) => set((s) => ({ targets: { ...s.targets, ...t } })),
      updateProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
    }),
    { name: "nordic-life-store" },
  ),
);

type CloudData = Pick<
  State,
  | "todos"
  | "habits"
  | "morningChecklist"
  | "foodRules"
  | "meals"
  | "water"
  | "fastFood"
  | "workouts"
  | "workoutTemplates"
  | "morning"
  | "weeklyPlan"
  | "income"
  | "targets"
  | "weightLog"
  | "medications"
  | "medicationLog"
  | "bioimpedanceHistory"
  | "calorieGoal"
  | "profile"
  | "exerciseNameCache"
  | "challengeStartDate"
>;

let cloudReady = false;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let authInitialized = false;

function pickCloudData(s: State): CloudData {
  return {
    todos: s.todos,
    habits: s.habits,
    morningChecklist: s.morningChecklist,
    foodRules: s.foodRules,
    meals: s.meals,
    water: s.water,
    fastFood: s.fastFood,
    workouts: s.workouts,
    workoutTemplates: s.workoutTemplates,
    morning: s.morning,
    weeklyPlan: s.weeklyPlan,
    income: s.income,
    targets: s.targets,
    weightLog: s.weightLog,
    medications: s.medications,
    medicationLog: s.medicationLog,
    bioimpedanceHistory: s.bioimpedanceHistory,
    calorieGoal: s.calorieGoal,
    profile: s.profile,
    exerciseNameCache: s.exerciseNameCache,
    challengeStartDate: s.challengeStartDate,
  };
}

async function pushCloudState(userId: string, s: State) {
  const { error } = await supabase.from("app_state").upsert({
    user_id: userId,
    data: pickCloudData(s),
    updated_at: new Date().toISOString(),
  });
  if (error) console.error(error);
}

async function pullCloudState(userId: string) {
  const { data, error } = await supabase
    .from("app_state")
    .select("data")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    console.error(error);
    cloudReady = true;
    return;
  }
  if (data?.data) {
    useStore.setState(data.data as Partial<State>);
  } else {
    await pushCloudState(userId, useStore.getState());
  }
  cloudReady = true;
}

useStore.subscribe((state) => {
  if (!cloudReady || !state.user) return;
  const userId = state.user.id;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushCloudState(userId, useStore.getState());
  }, 800);
});

export async function initAuth() {
  if (authInitialized) return;
  authInitialized = true;

  const { data } = await supabase.auth.getSession();
  const sessionUser = data.session?.user;
  if (sessionUser) {
    useStore.setState({ user: toUser(sessionUser, sessionUser.email ?? "") });
    await pullCloudState(sessionUser.id);
  }
  useStore.setState({ sessionLoaded: true });

  supabase.auth.onAuthStateChange((_event, session) => {
    const su = session?.user;
    if (su) {
      useStore.setState({ user: toUser(su, su.email ?? "") });
    } else {
      cloudReady = false;
      useStore.setState({ user: null });
    }
  });
}

export const todayKey = () => new Date().toISOString().slice(0, 10);
export const monthKey = () => new Date().toISOString().slice(0, 7);
export const isSunday = () => new Date().getDay() === 0;
export const currentSundayKey = () => {
  const d = new Date();
  const diff = d.getDay();
  d.setDate(d.getDate() - diff);
  return d.toISOString().slice(0, 10);
};