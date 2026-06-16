import { create } from "zustand";
import { persist } from "zustand/middleware";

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

export type User = { email: string };

type State = {
  user: User | null;
  todos: Todo[];
  habits: Habit[];
  morningChecklist: MorningItem[];
  foodRules: FoodRule[];
  meals: Meal[];
  water: Record<string, number>; // date -> liters
  fastFood: string[]; // dates
  workouts: WorkoutEntry[];
  morning: Record<string, MorningLog>;
  weeklyPlan: Record<string, boolean>; // sunday-date -> done
  income: Record<string, { income: number; saved: number }>; // YYYY-MM
  targets: Targets;

  login: (email: string, password: string) => Promise<void>;
  logout: () => void;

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

  setWeeklyPlan: (sundayDate: string, done: boolean) => void;
  setIncome: (ym: string, income: number, saved: number) => void;

  updateTargets: (t: Partial<Targets>) => void;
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
      todos: defaultTodos,
      habits: defaultHabits,
      morningChecklist: defaultMorning,
      foodRules: defaultFoodRules,
      meals: [],
      water: {},
      fastFood: [],
      workouts: [],
      morning: {},
      weeklyPlan: {},
      income: {},
      targets: defaultTargets,

      login: async (email) => {
        await new Promise((r) => setTimeout(r, 250));
        set({ user: { email } });
      },
      logout: () => set({ user: null }),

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

      setWeeklyPlan: (sundayDate, done) =>
        set((s) => ({ weeklyPlan: { ...s.weeklyPlan, [sundayDate]: done } })),
      setIncome: (ym, income, saved) =>
        set((s) => ({ income: { ...s.income, [ym]: { income, saved } } })),

      updateTargets: (t) => set((s) => ({ targets: { ...s.targets, ...t } })),
    }),
    { name: "nordic-life-store" },
  ),
);

export const todayKey = () => new Date().toISOString().slice(0, 10);
export const monthKey = () => new Date().toISOString().slice(0, 7);
export const isSunday = () => new Date().getDay() === 0;
export const currentSundayKey = () => {
  const d = new Date();
  const diff = d.getDay();
  d.setDate(d.getDate() - diff);
  return d.toISOString().slice(0, 10);
};