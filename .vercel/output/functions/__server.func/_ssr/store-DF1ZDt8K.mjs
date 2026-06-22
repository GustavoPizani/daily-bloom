import { n as persist, r as create } from "../_libs/zustand.mjs";
import { t as createClient } from "../_libs/supabase__supabase-js.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/store-DF1ZDt8K.js
var supabase = createClient("https://gqfvmtybhtzhwnrhcapm.supabase.co", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdxZnZtdHliaHR6aHducmhjYXBtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE2MTc1OTIsImV4cCI6MjA5NzE5MzU5Mn0.eQ4jBLrSnXUvbMoU7F-6MY-P-j3wM7iGfY6WOCyR3Ro");
function toUser(u, fallbackEmail) {
	return {
		id: u.id,
		email: u.email ?? fallbackEmail,
		forcePasswordChange: u.user_metadata?.force_password_change === true
	};
}
var uid = () => Math.random().toString(36).slice(2, 10);
var defaultTodos = [
	{
		id: uid(),
		title: "1h estudando habilidade nova",
		description: "Ex.: Vendas / Programação",
		done: false,
		paused: false
	},
	{
		id: uid(),
		title: "1h priorizando uma área específica da vida",
		done: false,
		paused: false
	},
	{
		id: uid(),
		title: "Guardar 20% da renda do mês",
		description: "Acompanhamento financeiro",
		done: false,
		paused: false
	}
];
var defaultHabits = [{
	id: uid(),
	title: "Nada de álcool",
	paused: false,
	history: {}
}, {
	id: uid(),
	title: "Nada de balada",
	paused: false,
	history: {}
}];
var defaultMorning = [
	{
		id: uid(),
		title: "Oração de gratidão ao acordar",
		paused: false
	},
	{
		id: uid(),
		title: "Meditar por 5 minutos",
		paused: false
	},
	{
		id: uid(),
		title: "Planejar o dia antes de trabalhar",
		paused: false
	},
	{
		id: uid(),
		title: "Ler 5 páginas de um livro",
		paused: false
	}
];
var defaultFoodRules = [{
	id: uid(),
	title: "Só comida de verdade (carne, carbo, vegetais)",
	paused: false
}];
var defaultTargets = {
	incomeSavePct: 20,
	sleepBy: "23:00",
	wakeBy: "06:00",
	waterLiters: 3,
	fastFoodEveryNDays: 15,
	trainPerWeek: 5,
	goals6m: "",
	goals2y: "",
	goals5y: ""
};
var useStore = create()(persist((set) => ({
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
	calorieGoal: 2e3,
	profile: {},
	login: async (email, password) => {
		const { data, error } = await supabase.auth.signInWithPassword({
			email,
			password
		});
		if (error) throw new Error(error.message);
		const u = data.user;
		if (!u) throw new Error("Não foi possível entrar.");
		cloudReady = false;
		set({ user: toUser(u, email) });
		await pullCloudState(u.id);
	},
	signup: async (email, password) => {
		const { data, error } = await supabase.auth.signUp({
			email,
			password
		});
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
	toggleTodo: (id) => set((s) => ({ todos: s.todos.map((t) => t.id === id ? {
		...t,
		done: !t.done
	} : t) })),
	addTodo: (t) => set((s) => ({ todos: [...s.todos, {
		...t,
		id: uid(),
		done: false,
		paused: false
	}] })),
	updateTodo: (id, patch) => set((s) => ({ todos: s.todos.map((t) => t.id === id ? {
		...t,
		...patch
	} : t) })),
	removeTodo: (id) => set((s) => ({ todos: s.todos.filter((t) => t.id !== id) })),
	toggleHabit: (id, date) => set((s) => ({ habits: s.habits.map((h) => h.id === id ? {
		...h,
		history: {
			...h.history,
			[date]: !h.history[date]
		}
	} : h) })),
	addHabit: (title) => set((s) => ({ habits: [...s.habits, {
		id: uid(),
		title,
		paused: false,
		history: {}
	}] })),
	updateHabit: (id, patch) => set((s) => ({ habits: s.habits.map((h) => h.id === id ? {
		...h,
		...patch
	} : h) })),
	removeHabit: (id) => set((s) => ({ habits: s.habits.filter((h) => h.id !== id) })),
	toggleMorning: (id, date) => set((s) => {
		const log = s.morning[date] ?? {
			date,
			checks: {}
		};
		return { morning: {
			...s.morning,
			[date]: {
				...log,
				checks: {
					...log.checks,
					[id]: !log.checks[id]
				}
			}
		} };
	}),
	setMorningTime: (date, key, value) => set((s) => {
		const log = s.morning[date] ?? {
			date,
			checks: {}
		};
		return { morning: {
			...s.morning,
			[date]: {
				...log,
				[key]: value
			}
		} };
	}),
	addMorningItem: (title) => set((s) => ({ morningChecklist: [...s.morningChecklist, {
		id: uid(),
		title,
		paused: false
	}] })),
	updateMorningItem: (id, patch) => set((s) => ({ morningChecklist: s.morningChecklist.map((m) => m.id === id ? {
		...m,
		...patch
	} : m) })),
	removeMorningItem: (id) => set((s) => ({ morningChecklist: s.morningChecklist.filter((m) => m.id !== id) })),
	addMeal: (m) => set((s) => ({ meals: [...s.meals, {
		...m,
		id: uid()
	}] })),
	removeMeal: (id) => set((s) => ({ meals: s.meals.filter((m) => m.id !== id) })),
	addWater: (date, liters) => set((s) => ({ water: {
		...s.water,
		[date]: Math.max(0, (s.water[date] ?? 0) + liters)
	} })),
	logFastFood: (date) => set((s) => ({ fastFood: [...s.fastFood, date] })),
	addFoodRule: (title) => set((s) => ({ foodRules: [...s.foodRules, {
		id: uid(),
		title,
		paused: false
	}] })),
	updateFoodRule: (id, patch) => set((s) => ({ foodRules: s.foodRules.map((r) => r.id === id ? {
		...r,
		...patch
	} : r) })),
	removeFoodRule: (id) => set((s) => ({ foodRules: s.foodRules.filter((r) => r.id !== id) })),
	addWorkout: (w) => set((s) => ({ workouts: [...s.workouts, {
		...w,
		id: uid()
	}] })),
	removeWorkout: (id) => set((s) => ({ workouts: s.workouts.filter((w) => w.id !== id) })),
	cacheExerciseGif: (name, gifUrl) => set((s) => ({ exerciseGifCache: {
		...s.exerciseGifCache,
		[name]: gifUrl
	} })),
	cacheExerciseNames: (entries) => set((s) => ({ exerciseNameCache: {
		...s.exerciseNameCache,
		...entries
	} })),
	addWorkoutTemplate: (name, exercises, configs) => set((s) => ({ workoutTemplates: [...s.workoutTemplates, {
		id: uid(),
		name,
		exercises,
		configs
	}] })),
	removeWorkoutTemplate: (id) => set((s) => ({ workoutTemplates: s.workoutTemplates.filter((t) => t.id !== id) })),
	updateWorkoutTemplate: (id, patch) => set((s) => ({ workoutTemplates: s.workoutTemplates.map((t) => t.id === id ? {
		...t,
		...patch
	} : t) })),
	duplicateWorkoutTemplate: (id) => set((s) => {
		const tpl = s.workoutTemplates.find((t) => t.id === id);
		if (!tpl) return s;
		return { workoutTemplates: [...s.workoutTemplates, {
			...tpl,
			id: uid(),
			name: `${tpl.name} (cópia)`
		}] };
	}),
	logWeight: (date, kg) => set((s) => ({ weightLog: {
		...s.weightLog,
		[date]: kg
	} })),
	toggleMedDose: (date, medId, doseIdx) => set((s) => {
		const dayLog = s.medicationLog[date] ?? {};
		const next = [...dayLog[medId] ?? Array(s.medications.find((m) => m.id === medId)?.timesPerDay ?? 1).fill(false)];
		next[doseIdx] = !next[doseIdx];
		return { medicationLog: {
			...s.medicationLog,
			[date]: {
				...dayLog,
				[medId]: next
			}
		} };
	}),
	addMedication: (m) => set((s) => ({ medications: [...s.medications, {
		...m,
		id: uid()
	}] })),
	removeMedication: (id) => set((s) => ({ medications: s.medications.filter((m) => m.id !== id) })),
	addBioReading: (r) => set((s) => ({
		bioimpedanceHistory: [...s.bioimpedanceHistory, {
			...r,
			id: uid()
		}],
		...r.bmr ? { calorieGoal: r.bmr } : {}
	})),
	removeBioReading: (id) => set((s) => ({ bioimpedanceHistory: s.bioimpedanceHistory.filter((r) => r.id !== id) })),
	setCalorieGoal: (kcal) => set({ calorieGoal: kcal }),
	setWeeklyPlan: (sundayDate, done) => set((s) => ({ weeklyPlan: {
		...s.weeklyPlan,
		[sundayDate]: done
	} })),
	setIncome: (ym, income, saved) => set((s) => ({ income: {
		...s.income,
		[ym]: {
			income,
			saved
		}
	} })),
	updateTargets: (t) => set((s) => ({ targets: {
		...s.targets,
		...t
	} })),
	updateProfile: (patch) => set((s) => ({ profile: {
		...s.profile,
		...patch
	} }))
}), { name: "nordic-life-store" }));
var cloudReady = false;
var pushTimer = null;
var authInitialized = false;
function pickCloudData(s) {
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
		challengeStartDate: s.challengeStartDate
	};
}
async function pushCloudState(userId, s) {
	const { error } = await supabase.from("app_state").upsert({
		user_id: userId,
		data: pickCloudData(s),
		updated_at: (/* @__PURE__ */ new Date()).toISOString()
	});
	if (error) console.error(error);
}
async function pullCloudState(userId) {
	const { data, error } = await supabase.from("app_state").select("data").eq("user_id", userId).maybeSingle();
	if (error) {
		console.error(error);
		cloudReady = true;
		return;
	}
	if (data?.data) useStore.setState(data.data);
	else await pushCloudState(userId, useStore.getState());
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
async function initAuth() {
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
		if (su) useStore.setState({ user: toUser(su, su.email ?? "") });
		else {
			cloudReady = false;
			useStore.setState({ user: null });
		}
	});
}
var todayKey = () => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
var monthKey = () => (/* @__PURE__ */ new Date()).toISOString().slice(0, 7);
var isSunday = () => (/* @__PURE__ */ new Date()).getDay() === 0;
var currentSundayKey = () => {
	const d = /* @__PURE__ */ new Date();
	const diff = d.getDay();
	d.setDate(d.getDate() - diff);
	return d.toISOString().slice(0, 10);
};
//#endregion
export { supabase as a, monthKey as i, initAuth as n, todayKey as o, isSunday as r, useStore as s, currentSundayKey as t };
