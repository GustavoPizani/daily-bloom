import { create } from "zustand";
import { persist } from "zustand/middleware";
import { supabase } from "./supabaseClient";
import { garantirInscricao } from "./push";
import { gravarNuvem, type BancoEstado } from "./sincronizacao";
import { zerarDados } from "./copiaReset";

export type ResultadoNuvem = { ok: boolean; mensagem: string };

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

export type WorkoutSet = { reps: number; load: number };

export type WorkoutEntry = {
  id: string;
  date: string;
  exercise: string;
  sets: number;
  reps: number;
  load: number;
  setsDetail?: WorkoutSet[]; // every work set as performed (newer entries)
};

export type ProgressionPolicy = "off" | "linear" | "double";

export type ExerciseConfig = {
  targetSets: number;
  targetReps: number; // top of the rep range for double progression
  restSeconds: number;
  progression?: ProgressionPolicy; // default "double"
  repMin?: number; // bottom of the rep range (double progression)
  increment?: number; // kg added on progression (default 2.5)
};

/** What we know about an exercise from the free-exercise-db, keyed by the name shown in the app. */
export type ExerciseMeta = {
  sourceName: string;
  catalogId?: string; // openGym catalogue id
  bodyPart?: string;
  muscleMap?: Record<string, number>; // precise body-map weights (catalogue)
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: string;
  mechanic: string | null;
  images: string[]; // full URLs
};

export type Hero = {
  name: string;
  avatarSeed: string;
  body?: "male" | "female"; // which hero art to show (defaults from profile.sex)
  lastSeenLevel?: number;
  seenAchievements?: string[];
};

export type WorkoutTemplate = {
  id: string;
  name: string;
  exercises: string[]; // exercise names in order
  configs?: Record<string, ExerciseConfig>;
};

/** One finished workout session, with its energy estimate. */
export type TrainingSession = {
  id: string;
  date: string;
  template: string;
  minutes: number;
  sets: number;
  volumeKg: number;
  kcal: number;
  met: number;
  intensity: "leve" | "moderado" | "intenso";
  prs: number;
  startedAt?: string; // ISO — the window the watch data is read for
  endedAt?: string;
  kcalSource?: "relogio" | "fc" | "estimativa";
  estimateKcal?: number; // the questionnaire figure, kept when watch data replaces kcal
  hr?: { avg: number; max: number | null; min: number | null };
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
  challengeLength?: number; // days in the challenge (default 180)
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
  todoHistory: Record<string, Record<string, boolean>>; // date -> todoId -> done
  habits: Habit[];
  morningChecklist: MorningItem[];
  foodRules: FoodRule[];
  meals: Meal[];
  water: Record<string, number>; // date -> liters
  fastFood: string[]; // dates
  workouts: WorkoutEntry[];
  workoutTemplates: WorkoutTemplate[];
  trainingSessions: TrainingSession[];
  addTrainingSession: (t: Omit<TrainingSession, "id"> & { id?: string }) => void;
  updateTrainingSession: (id: string, patch: Partial<TrainingSession>) => void;
  morning: Record<string, MorningLog>;
  weeklyPlan: Record<string, boolean>; // sunday-date -> done
  income: Record<string, { income: number; saved: number }>; // YYYY-MM
  targets: Targets;
  challengeStartDate: string | null; // YYYY-MM-DD
  setChallengeStartDate: (date: string) => void;
  /** false = brand-new account that still has to go through the first-access setup. */
  onboarded?: boolean;
  setOnboarded: (v: boolean) => void;
  /**
   * "Recomeçar do zero". Só aplica aqui se a nuvem gravar primeiro. Se falhar, nada muda.
   * Mantém fichas, perfil, medidas, remédios, registro de remédios e meta de calorias.
   */
  zerarAgora: () => Promise<ResultadoNuvem>;
  /** Troca os dados pela cópia (já validada). Só aplica se a nuvem gravar primeiro. */
  restaurarCopia: (dados: Record<string, unknown>) => Promise<ResultadoNuvem>;

  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  logout: () => Promise<void>;

  toggleTodo: (id: string, date?: string) => void;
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
  exerciseMeta: Record<string, ExerciseMeta>; // display name → source data
  cacheExerciseMeta: (entries: Record<string, ExerciseMeta>) => void;
  hero: Hero;
  updateHero: (patch: Partial<Hero>) => void;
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
    (set, get) => ({
      user: null,
      sessionLoaded: false,
      todos: defaultTodos,
      todoHistory: {},
      habits: defaultHabits,
      morningChecklist: defaultMorning,
      foodRules: defaultFoodRules,
      meals: [],
      water: {},
      fastFood: [],
      workouts: [],
      workoutTemplates: [],
      trainingSessions: [],
      exerciseGifCache: {},
      exerciseNameCache: {},
      exerciseMeta: {},
      hero: { name: "", avatarSeed: uid() },
      morning: {},
      weeklyPlan: {},
      income: {},
      targets: defaultTargets,
      challengeStartDate: null,
      setChallengeStartDate: (date) => set({ challengeStartDate: date }),
      setOnboarded: (v) => set({ onboarded: v }),
      zerarAgora: async () => {
        const s = get();
        if (!s.user || !cloudReady) return { ok: false, mensagem: "Aguarde a sincronização terminar e tente de novo. Nada foi zerado." };
        const dados = zerarDados(pickCloudData(s) as unknown as Record<string, unknown>, blankUserData() as unknown as Record<string, unknown>);
        return aplicarNuvem(s.user.id, dados as unknown as CloudData, "zerar");
      },
      restaurarCopia: async (copia) => {
        const s = get();
        if (!s.user || !cloudReady) return { ok: false, mensagem: "Aguarde a sincronização terminar e tente de novo. Nada foi alterado." };
        // Só as chaves que o app conhece; o resto do arquivo é ignorado.
        const vazio = blankUserData() as unknown as Record<string, unknown>;
        const dados: Record<string, unknown> = { ...vazio, onboarded: true };
        for (const k of Object.keys(vazio)) if (k in copia) dados[k] = copia[k];
        return aplicarNuvem(s.user.id, dados as unknown as CloudData, "restaurar");
      },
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
        cloudReady = false;
        ultimoAtualizado = null;
        await supabase.auth.signOut();
        set({ user: null, ...blankUserData() });
      },

      toggleTodo: (id, date = todayKey()) =>
        set((s) => {
          const day = s.todoHistory[date] ?? {};
          return { todoHistory: { ...s.todoHistory, [date]: { ...day, [id]: !day[id] } } };
        }),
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
      addTrainingSession: (t) =>
        set((s) => ({ trainingSessions: [...(s.trainingSessions ?? []), { ...t, id: t.id ?? uid() }] })),
      updateTrainingSession: (id, patch) =>
        set((s) => ({
          trainingSessions: (s.trainingSessions ?? []).map((t) => (t.id === id ? { ...t, ...patch } : t)),
        })),
      removeWorkout: (id) => set((s) => ({ workouts: s.workouts.filter((w) => w.id !== id) })),
      cacheExerciseGif: (name, gifUrl) =>
        set((s) => ({ exerciseGifCache: { ...s.exerciseGifCache, [name]: gifUrl } })),
      cacheExerciseNames: (entries) =>
        set((s) => ({ exerciseNameCache: { ...s.exerciseNameCache, ...entries } })),
      cacheExerciseMeta: (entries) =>
        set((s) => ({ exerciseMeta: { ...s.exerciseMeta, ...entries } })),
      updateHero: (patch) => set((s) => ({ hero: { ...s.hero, ...patch } })),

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
  | "todoHistory"
  | "habits"
  | "morningChecklist"
  | "foodRules"
  | "meals"
  | "water"
  | "fastFood"
  | "workouts"
  | "workoutTemplates"
  | "trainingSessions"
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
  | "exerciseMeta"
  | "exerciseGifCache"
  | "hero"
  | "challengeStartDate"
  | "onboarded"
>;

/**
 * An empty account: what a new user starts with, and what the device is wiped to on logout so
 * one person's data never leaks into the next account opened on the same phone.
 */
function blankUserData(): CloudData {
  return {
    todos: [],
    todoHistory: {},
    habits: [],
    morningChecklist: [],
    foodRules: [],
    meals: [],
    water: {},
    fastFood: [],
    workouts: [],
    workoutTemplates: [],
    trainingSessions: [],
    morning: {},
    weeklyPlan: {},
    income: {},
    targets: { ...defaultTargets },
    weightLog: {},
    medications: [],
    medicationLog: {},
    bioimpedanceHistory: [],
    calorieGoal: 2000,
    profile: {},
    exerciseNameCache: {},
    exerciseMeta: {},
    exerciseGifCache: {},
    hero: { name: "", avatarSeed: uid() },
    challengeStartDate: null,
    onboarded: false,
  };
}

let cloudReady = false;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let authInitialized = false;

function pickCloudData(s: State): CloudData {
  return {
    todos: s.todos,
    todoHistory: s.todoHistory,
    habits: s.habits,
    morningChecklist: s.morningChecklist,
    foodRules: s.foodRules,
    meals: s.meals,
    water: s.water,
    fastFood: s.fastFood,
    workouts: s.workouts,
    workoutTemplates: s.workoutTemplates,
    trainingSessions: s.trainingSessions,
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
    exerciseMeta: s.exerciseMeta,
    exerciseGifCache: s.exerciseGifCache,
    hero: s.hero,
    challengeStartDate: s.challengeStartDate,
    onboarded: s.onboarded,
  };
}

// Versão da linha na nuvem que este aparelho leu (updated_at). Gravação só passa se ainda for essa.
let ultimoAtualizado: string | null = null;

const bancoSupabase: BancoEstado = {
  async lerAtualizado(userId) {
    const { data, error } = await supabase.from("app_state").select("updated_at").eq("user_id", userId).maybeSingle();
    return { atualizadoEm: (data?.updated_at as string | undefined) ?? null, erro: error ? { message: error.message } : null };
  },
  async inserir(userId, dados, agora) {
    const { error } = await supabase.from("app_state").insert({ user_id: userId, data: dados, updated_at: agora });
    return { erro: error ? { message: error.message } : null };
  },
  async atualizarSe(userId, dados, agora, esperado) {
    const { data, error } = await supabase
      .from("app_state")
      .update({ data: dados, updated_at: agora })
      .eq("user_id", userId)
      .eq("updated_at", esperado)
      .select("user_id");
    return { linhas: data?.length ?? 0, erro: error ? { message: error.message } : null };
  },
};

/** Grava os dados atuais. Se outro aparelho gravou antes, recarrega da nuvem em vez de sobrescrever. */
async function enviarNuvem(userId: string) {
  const r = await gravarNuvem(bancoSupabase, userId, pickCloudData(useStore.getState()), ultimoAtualizado);
  if (r.status === "ok") ultimoAtualizado = r.atualizadoEm;
  else if (r.status === "conflito") await pullCloudState(userId);
  else console.error(r.mensagem);
}

/** Grava `dados` na nuvem e só então aplica localmente. Se a nuvem recusar, nada muda aqui. */
async function aplicarNuvem(userId: string, dados: CloudData, acao: "zerar" | "restaurar"): Promise<ResultadoNuvem> {
  const r = await gravarNuvem(bancoSupabase, userId, dados, ultimoAtualizado);
  if (r.status === "conflito")
    return {
      ok: false,
      mensagem: `Outro aparelho gravou dados agora. Nada foi ${acao === "zerar" ? "zerado" : "alterado"}. Abra o app, confira e tente de novo.`,
    };
  if (r.status === "erro")
    return {
      ok: false,
      mensagem: `Não foi possível gravar na nuvem. Verifique a internet. Nada foi ${acao === "zerar" ? "zerado" : "alterado"}.`,
    };
  ultimoAtualizado = r.atualizadoEm;
  useStore.setState(dados as Partial<State>);
  return { ok: true, mensagem: "" };
}

/** Dados do usuário no formato da cópia (sem e-mail, senha ou token). */
export function dadosParaCopia(): Record<string, unknown> {
  return pickCloudData(useStore.getState()) as unknown as Record<string, unknown>;
}

async function pullCloudState(userId: string) {
  const { data, error } = await supabase
    .from("app_state")
    .select("data, updated_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    console.error(error);
    cloudReady = true;
    return;
  }
  ultimoAtualizado = (data?.updated_at as string | undefined) ?? null;
  if (data?.data) {
    // Start from a blank account so nothing from a previous user on this device survives;
    // accounts saved before onboarding existed count as already set up.
    useStore.setState({ ...blankUserData(), onboarded: true, ...(data.data as Partial<State>) });
  } else {
    // First login ever: empty account, first-access setup pending.
    useStore.setState(blankUserData());
    await enviarNuvem(userId);
  }
  cloudReady = true;
}

// Gravação na nuvem pendente (espera 800 ms para juntar mudanças).
let pendenteUserId: string | null = null;

useStore.subscribe((state) => {
  if (!cloudReady || !state.user) return;
  const userId = state.user.id;
  pendenteUserId = userId;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pendenteUserId = null;
    void enviarNuvem(userId);
  }, 800);
});

// Se o app vai para segundo plano (ou fecha) com uma gravação pendente, grava agora.
// Sem isso, o treino salvo nos últimos 800 ms poderia ficar só no aparelho.
function gravarPendenteAgora() {
  if (!pendenteUserId) return;
  if (pushTimer) clearTimeout(pushTimer);
  const userId = pendenteUserId;
  pendenteUserId = null;
  void enviarNuvem(userId);
}
if (typeof window !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") gravarPendenteAgora();
  });
  window.addEventListener("pagehide", gravarPendenteAgora);
}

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

  supabase.auth.onAuthStateChange((event, session) => {
    const su = session?.user;
    if (su) {
      useStore.setState({ user: toUser(su, su.email ?? "") });
      // Depois do login, garante a inscrição deste aparelho (sem bloquear a tela).
      if (event === "SIGNED_IN") garantirInscricao().catch(() => {});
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