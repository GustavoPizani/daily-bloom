import { i as __toESM } from "../_runtime.mjs";
import { n as require_jsx_runtime, r as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { i as monthKey, o as todayKey, r as isSunday, s as useStore, t as currentSundayKey } from "./store-DF1ZDt8K.mjs";
import { E as Droplets, T as Dumbbell, a as TrendingDown, c as Target, d as Sparkles, h as Play, i as TrendingUp, j as Check, m as Plus, n as Utensils, t as X, u as Sun, x as LoaderCircle, y as Minus } from "../_libs/lucide-react.mjs";
import { n as Card, r as Section, t as AppShell } from "./AppShell-DdKLX6Tl.mjs";
import { n as coachHealth } from "./groq-CTwOjHtr.mjs";
import { a as ReferenceLine, i as Line, n as YAxis, o as ResponsiveContainer, r as XAxis, t as LineChart } from "../_libs/recharts+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-BwrR0yZ6.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var METRICS = [
	{
		key: "weight",
		label: "Peso",
		unit: "kg",
		color: "#6366f1",
		decimals: 1
	},
	{
		key: "muscleKg",
		label: "Músculo",
		unit: "kg",
		color: "#10b981",
		decimals: 1
	},
	{
		key: "fatPct",
		label: "Gordura",
		unit: "%",
		color: "#f43f5e",
		decimals: 1
	}
];
function HealthDashboard() {
	const bioHistory = useStore((s) => s.bioimpedanceHistory);
	const meals = useStore((s) => s.meals);
	const workouts = useStore((s) => s.workouts);
	const [activeMetric, setActiveMetric] = (0, import_react.useState)("weight");
	const bioData = (0, import_react.useMemo)(() => {
		return [...bioHistory].sort((a, b) => a.date.localeCompare(b.date));
	}, [bioHistory]);
	const latest = bioData[bioData.length - 1];
	const previous = bioData.length >= 2 ? bioData[bioData.length - 2] : null;
	const activeConfig = METRICS.find((m) => m.key === activeMetric);
	const chartData = (0, import_react.useMemo)(() => {
		return bioData.map((entry) => ({
			date: entry.date,
			value: entry[activeMetric]
		}));
	}, [bioData, activeMetric]);
	const domain = (0, import_react.useMemo)(() => {
		if (chartData.length === 0) return [0, 100];
		const values = chartData.map((d) => d.value).filter((v) => v != null);
		const min = Math.min(...values);
		const max = Math.max(...values);
		const pad = Math.max((max - min) * .15, 1);
		return [Math.floor(min - pad), Math.ceil(max + pad)];
	}, [chartData]);
	const fatLossPrediction = (0, import_react.useMemo)(() => {
		if (bioData.length === 0) return null;
		const latestBio = bioData[bioData.length - 1];
		if (!latestBio.bmr) return null;
		const today = /* @__PURE__ */ new Date();
		const last7Days = Array.from({ length: 7 }, (_, i) => {
			const d = new Date(today);
			d.setDate(d.getDate() - i);
			return d.toISOString().slice(0, 10);
		});
		const recentMeals = meals.filter((m) => last7Days.includes(m.date));
		if (recentMeals.length === 0) return null;
		const daysWithMeals = new Set(recentMeals.map((m) => m.date)).size;
		const avgCalories = recentMeals.reduce((acc, m) => acc + m.calories, 0) / daysWithMeals;
		const recentWorkouts = workouts.filter((w) => last7Days.includes(w.date));
		const workoutDays = new Set(recentWorkouts.map((w) => w.date)).size;
		let activityFactor = 1.2;
		if (workoutDays >= 5) activityFactor = 1.55;
		else if (workoutDays >= 3) activityFactor = 1.375;
		const deficit = latestBio.bmr * activityFactor - avgCalories;
		if (deficit <= 0) return null;
		const weeklyFatLossKg = deficit * 7 / 7700;
		return {
			deficit: Math.round(deficit),
			weeklyKg: weeklyFatLossKg,
			workoutDays,
			avgCalories: Math.round(avgCalories)
		};
	}, [
		bioData,
		meals,
		workouts
	]);
	if (bioData.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
		title: "Evolucao corporal",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "py-4 text-center text-sm text-muted-foreground",
			children: "Adicione dados de bioimpedancia na aba Saude para acompanhar sua evolucao."
		}) })
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Composicao corporal",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-3 gap-2",
					children: METRICS.map((m) => {
						const val = latest?.[m.key];
						const prev = previous?.[m.key];
						const delta = val != null && prev != null ? val - prev : null;
						const isGood = m.key === "weight" || m.key === "fatPct" ? (delta ?? 0) < 0 : (delta ?? 0) > 0;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setActiveMetric(m.key),
							className: `rounded-xl border p-3 text-left transition-colors ${activeMetric === m.key ? "border-accent/50 bg-accent/5" : "border-border/60"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] uppercase tracking-wider text-muted-foreground",
									children: m.label
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-1 text-lg font-semibold",
									style: { color: m.color },
									children: [val != null ? val.toFixed(m.decimals) : "—", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] text-muted-foreground ml-0.5",
										children: m.unit
									})]
								}),
								delta != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `mt-1 flex items-center gap-0.5 text-[10px] ${isGood ? "text-emerald-400" : "text-rose-400"}`,
									children: [
										delta === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "h-2.5 w-2.5" }) : delta < 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingDown, { className: "h-2.5 w-2.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "h-2.5 w-2.5" }),
										delta > 0 ? "+" : "",
										delta.toFixed(m.decimals),
										m.unit
									]
								})
							]
						}, m.key);
					})
				})
			}),
			bioData.length >= 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: `${activeConfig.label} ao longo do tempo`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "p-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-48",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
							width: "100%",
							height: "100%",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(LineChart, {
								data: chartData,
								margin: {
									top: 8,
									right: 8,
									bottom: 0,
									left: -20
								},
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
										dataKey: "date",
										tick: {
											fill: "var(--color-muted-foreground)",
											fontSize: 10
										},
										tickLine: false,
										axisLine: false,
										tickFormatter: (val) => {
											const parts = val.split("-");
											return `${parts[2]}/${parts[1]}`;
										}
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
										domain,
										tick: {
											fill: "var(--color-muted-foreground)",
											fontSize: 10
										},
										tickLine: false,
										axisLine: false,
										tickFormatter: (val) => `${val}`,
										width: 40
									}),
									latest && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReferenceLine, {
										y: latest[activeMetric],
										stroke: activeConfig.color,
										strokeDasharray: "3 3",
										strokeOpacity: .3
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
										type: "monotone",
										dataKey: "value",
										stroke: activeConfig.color,
										strokeWidth: 2.5,
										dot: {
											r: 4,
											fill: activeConfig.color,
											strokeWidth: 0
										},
										activeDot: {
											r: 6,
											fill: activeConfig.color,
											stroke: "var(--color-background)",
											strokeWidth: 2
										}
									})
								]
							})
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-2 flex items-center justify-between px-1 text-[10px] text-muted-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [bioData.length, " registros"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							activeConfig.label,
							": ",
							(latest?.[activeMetric])?.toFixed(activeConfig.decimals) ?? "—",
							activeConfig.unit
						] })]
					})]
				})
			}),
			latest && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Detalhes do ultimo exame",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-x-4 gap-y-3",
					children: [
						latest.fatKg != null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioDetail, {
							label: "Gordura",
							value: `${latest.fatKg}kg`
						}),
						latest.bmr != null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioDetail, {
							label: "TMB",
							value: `${latest.bmr}kcal`
						}),
						latest.visceralFat != null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioDetail, {
							label: "G. Visceral",
							value: String(latest.visceralFat),
							warn: latest.visceralFat > 12
						}),
						latest.bmi != null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioDetail, {
							label: "IMC",
							value: String(latest.bmi)
						}),
						latest.waterPct != null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioDetail, {
							label: "Agua",
							value: `${latest.waterPct}%`
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioDetail, {
							label: "Data",
							value: formatDate(latest.date)
						})
					]
				}) })
			}),
			fatLossPrediction && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Previsao de perda",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[10px] uppercase tracking-wider text-muted-foreground",
						children: "Deficit diario"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-0.5 text-lg font-semibold text-accent",
						children: [fatLossPrediction.deficit, " kcal"]
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[10px] uppercase tracking-wider text-muted-foreground",
						children: "Perda semanal"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-0.5 text-lg font-semibold text-accent",
						children: [fatLossPrediction.weeklyKg.toFixed(2), " kg"]
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-3 text-xs text-muted-foreground border-t border-border/40 pt-3",
					children: [
						"Baseado em ",
						fatLossPrediction.workoutDays,
						" treinos/sem e ",
						fatLossPrediction.avgCalories,
						" kcal/dia de media."
					]
				})] })
			})
		]
	});
}
function BioDetail({ label, value, warn }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-[10px] uppercase tracking-wider text-muted-foreground",
		children: label
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: `mt-0.5 text-sm font-medium ${warn ? "text-destructive" : ""}`,
		children: value
	})] });
}
function formatDate(date) {
	const [, m, d] = date.split("-");
	return `${d}/${m}`;
}
function Dashboard() {
	const date = todayKey();
	const ym = monthKey();
	const sundayKey = currentSundayKey();
	const allTodos = useStore((s) => s.todos);
	const allHabits = useStore((s) => s.habits);
	const allMorning = useStore((s) => s.morningChecklist);
	const todos = allTodos.filter((t) => !t.paused);
	const habits = allHabits.filter((h) => !h.paused);
	const morningList = allMorning.filter((m) => !m.paused);
	const targets = useStore((s) => s.targets);
	const income = useStore((s) => s.income[ym]);
	const weeklyPlan = useStore((s) => s.weeklyPlan[sundayKey] ?? false);
	const challengeStartDate = useStore((s) => s.challengeStartDate);
	const setChallengeStartDate = useStore((s) => s.setChallengeStartDate);
	const meals = useStore((s) => s.meals);
	const water = useStore((s) => s.water);
	const workouts = useStore((s) => s.workouts);
	const morning = useStore((s) => s.morning);
	const calorieGoal = useStore((s) => s.calorieGoal);
	const weightLog = useStore((s) => s.weightLog);
	const bioHistory = useStore((s) => s.bioimpedanceHistory);
	const toggleTodo = useStore((s) => s.toggleTodo);
	const addTodo = useStore((s) => s.addTodo);
	const removeTodo = useStore((s) => s.removeTodo);
	const toggleHabit = useStore((s) => s.toggleHabit);
	const setIncome = useStore((s) => s.setIncome);
	const setWeeklyPlan = useStore((s) => s.setWeeklyPlan);
	const [newTodo, setNewTodo] = (0, import_react.useState)("");
	const [activeTab, setActiveTab] = (0, import_react.useState)("hoje");
	const [aiReport, setAiReport] = (0, import_react.useState)(null);
	const [aiLoading, setAiLoading] = (0, import_react.useState)(false);
	const completed = todos.filter((t) => t.done).length;
	const progress = todos.length ? Math.round(completed / todos.length * 100) : 0;
	const incomeValue = income?.income ?? 0;
	const savedValue = income?.saved ?? 0;
	const targetSave = Math.round(incomeValue * targets.incomeSavePct / 100);
	const challengeDays = (0, import_react.useMemo)(() => {
		if (!challengeStartDate) return null;
		const start = /* @__PURE__ */ new Date(challengeStartDate + "T00:00:00");
		const now = /* @__PURE__ */ new Date();
		now.setHours(0, 0, 0, 0);
		const elapsed = Math.floor((now.getTime() - start.getTime()) / 864e5);
		const total = 180;
		return {
			elapsed: Math.max(0, elapsed),
			remaining: Math.max(0, total - elapsed),
			total
		};
	}, [challengeStartDate]);
	const todayMeals = meals.filter((m) => m.date === date);
	const todayCal = todayMeals.reduce((s, m) => s + m.calories, 0);
	const todayProtein = todayMeals.reduce((s, m) => s + m.protein, 0);
	const todayWater = water[date] ?? 0;
	const todayWorkouts = workouts.filter((w) => w.date === date);
	const todayHabitsDone = habits.filter((h) => h.history[date] === true).length;
	const todayMorningDone = Object.values(morning[date]?.checks ?? {}).filter(Boolean).length;
	const weekStart = (0, import_react.useMemo)(() => {
		const d = /* @__PURE__ */ new Date();
		d.setDate(d.getDate() - d.getDay());
		d.setHours(0, 0, 0, 0);
		return d;
	}, []);
	const trainedThisWeek = new Set(workouts.filter((w) => /* @__PURE__ */ new Date(w.date + "T00:00:00") >= weekStart).map((w) => w.date)).size;
	const last7Days = (0, import_react.useMemo)(() => {
		return Array.from({ length: 7 }, (_, i) => {
			const d = /* @__PURE__ */ new Date();
			d.setDate(d.getDate() - (6 - i));
			return d.toISOString().slice(0, 10);
		});
	}, []);
	const dayHistory = (0, import_react.useMemo)(() => last7Days.map((day) => {
		const dayMeals = meals.filter((m) => m.date === day);
		const dayCal = dayMeals.reduce((s, m) => s + m.calories, 0);
		const dayProtein = dayMeals.reduce((s, m) => s + m.protein, 0);
		const dayWater = water[day] ?? 0;
		const hasWorkout = workouts.some((w) => w.date === day);
		const habitsDone = habits.filter((h) => h.history[day] === true).length;
		const morningDone = Object.values(morning[day]?.checks ?? {}).filter(Boolean).length;
		const weight = weightLog[day];
		return {
			day,
			label: day === date ? "Hoje" : (/* @__PURE__ */ new Date(day + "T12:00:00")).toLocaleDateString("pt-BR", {
				weekday: "short",
				day: "2-digit"
			}),
			dayCal,
			dayProtein,
			dayWater,
			hasWorkout,
			habitsDone,
			morningDone,
			weight,
			hasMeals: dayMeals.length > 0
		};
	}), [
		last7Days,
		meals,
		water,
		workouts,
		habits,
		morning,
		weightLog,
		date
	]);
	const latestBio = [...bioHistory].sort((a, b) => b.date.localeCompare(a.date))[0];
	const handleAiCoach = async () => {
		setAiLoading(true);
		setAiReport(null);
		try {
			setAiReport(await coachHealth({
				weight: weightLog[date] ?? latestBio?.weight,
				muscleKg: latestBio?.muscleKg,
				fatPct: latestBio?.fatPct,
				bmr: latestBio?.bmr,
				calorieGoal,
				todayCalories: todayCal,
				todayProtein,
				todayWater,
				workoutDaysThisWeek: trainedThisWeek,
				bioNotes: latestBio?.notes
			}));
		} catch {
			setAiReport("Erro ao consultar o coach. Tente novamente.");
		} finally {
			setAiLoading(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: "Hoje",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[10px] uppercase tracking-[0.22em] text-muted-foreground",
							children: (/* @__PURE__ */ new Date()).toLocaleDateString("pt-BR", { weekday: "long" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-2xl font-medium tracking-tight",
							children: (/* @__PURE__ */ new Date()).toLocaleDateString("pt-BR", {
								day: "2-digit",
								month: "long"
							})
						})] }), challengeDays ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-right",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-2xl font-medium text-accent",
								children: challengeDays.remaining
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] uppercase tracking-wider text-muted-foreground",
								children: "dias restantes"
							})]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setChallengeStartDate(todayKey()),
							className: "flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent/10 px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-accent",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "h-3 w-3" }), "Iniciar desafio"]
						})]
					}),
					challengeDays && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-2 flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-1 flex-1 overflow-hidden rounded-full bg-muted",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "h-full bg-accent transition-all",
								style: { width: `${challengeDays.elapsed / challengeDays.total * 100}%` }
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-[10px] text-muted-foreground shrink-0",
							children: [
								"dia ",
								challengeDays.elapsed,
								"/180"
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-2 flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-1 flex-1 overflow-hidden rounded-full bg-muted",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "h-full bg-accent transition-all",
								style: { width: `${progress}%` }
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-[10px] text-muted-foreground shrink-0",
							children: [progress, "% to-dos"]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mb-6 flex gap-6 border-b border-border",
				children: ["hoje", "acompanhamento"].map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => setActiveTab(tab),
					className: `pb-2.5 text-sm font-medium capitalize transition-colors ${activeTab === tab ? "border-b-2 border-accent text-foreground" : "text-muted-foreground hover:text-foreground"}`,
					children: tab === "hoje" ? "Hoje" : "Acompanhamento"
				}, tab))
			}),
			activeTab === "hoje" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-6 grid grid-cols-4 gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricChip, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Utensils, { className: "h-3.5 w-3.5" }),
							label: calorieGoal > 0 ? "Déficit" : "Kcal",
							value: calorieGoal > 0 ? String(calorieGoal - todayCal) : String(todayCal),
							accent: calorieGoal > 0 && calorieGoal - todayCal > 0
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricChip, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Droplets, { className: "h-3.5 w-3.5" }),
							label: "Água",
							value: `${todayWater}L`,
							accent: todayWater >= targets.waterLiters
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricChip, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dumbbell, { className: "h-3.5 w-3.5" }),
							label: "Treino",
							value: todayWorkouts.length > 0 ? "✓" : "—",
							accent: todayWorkouts.length > 0
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricChip, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "h-3.5 w-3.5" }),
							label: "Manhã",
							value: `${todayMorningDone}/${morningList.length}`,
							accent: todayMorningDone === morningList.length && morningList.length > 0
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Section, {
					title: "To-dos do dia",
					children: [todos.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
						className: "flex items-start gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => toggleTodo(t.id),
								className: `mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border ${t.done ? "border-accent bg-accent" : "border-border"}`,
								children: t.done && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
									className: "h-3.5 w-3.5 text-accent-foreground",
									strokeWidth: 2.5
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-sm ${t.done ? "text-muted-foreground line-through" : ""}`,
									children: t.title
								}), t.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-xs text-muted-foreground",
									children: t.description
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => removeTodo(t.id),
								className: "text-muted-foreground hover:text-destructive",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
							})
						]
					}, t.id)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: (e) => {
							e.preventDefault();
							if (!newTodo.trim()) return;
							addTodo({ title: newTodo.trim() });
							setNewTodo("");
						},
						className: "flex items-center gap-2 rounded-xl border border-dashed border-border/70 px-4 py-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: newTodo,
							onChange: (e) => setNewTodo(e.target.value),
							placeholder: "Adicionar to-do",
							className: "flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Hábitos de hoje",
					children: habits.map((h) => {
						const done = h.history[date];
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm",
								children: h.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => toggleHabit(h.id, date),
									className: `rounded-md border px-3 py-1.5 text-[11px] uppercase tracking-wider ${done === true ? "border-accent bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`,
									children: "Sim"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => useStore.setState((s) => ({ habits: s.habits.map((x) => x.id === h.id ? {
										...x,
										history: {
											...x.history,
											[date]: false
										}
									} : x) })),
									className: `rounded-md border px-3 py-1.5 text-[11px] uppercase tracking-wider ${done === false ? "border-destructive bg-destructive text-destructive-foreground" : "border-border text-muted-foreground"}`,
									children: "Não"
								})]
							})]
						}, h.id);
					})
				}),
				isSunday() && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Domingo — planejar a semana",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm",
							children: "Planejar metas da semana"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setWeeklyPlan(sundayKey, !weeklyPlan),
							className: `flex h-5 w-5 items-center justify-center rounded-sm border ${weeklyPlan ? "border-accent bg-accent" : "border-border"}`,
							children: weeklyPlan && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
								className: "h-3.5 w-3.5 text-accent-foreground",
								strokeWidth: 2.5
							})
						})]
					})
				})
			] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Coach IA",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: aiReport ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-sm leading-relaxed text-foreground whitespace-pre-wrap",
							children: aiReport
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setAiReport(null),
							className: "text-[10px] uppercase tracking-wider text-muted-foreground underline-offset-2 hover:underline",
							children: "Nova análise"
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground",
							children: "Análise completa: calorias, proteína, água, treinos, peso e bioimpedância."
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: handleAiCoach,
							disabled: aiLoading,
							className: "flex w-full items-center justify-center gap-2 rounded-xl border border-accent/30 bg-accent/10 py-3 text-sm font-medium text-accent disabled:opacity-60",
							children: [aiLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4" }), aiLoading ? "Analisando…" : "Consultar coach IA"]
						})]
					}) })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Metas de hoje",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GoalCard, {
								label: "Calorias",
								current: todayCal,
								target: calorieGoal,
								unit: "kcal",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Utensils, { className: "h-4 w-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GoalCard, {
								label: "Água",
								current: todayWater,
								target: targets.waterLiters,
								unit: "L",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Droplets, { className: "h-4 w-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GoalCard, {
								label: "Treinos/sem",
								current: trainedThisWeek,
								target: targets.trainPerWeek,
								unit: "dias",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dumbbell, { className: "h-4 w-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GoalCard, {
								label: "Hábitos",
								current: todayHabitsDone,
								target: habits.length,
								unit: "",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Target, { className: "h-4 w-4" })
							})
						]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Últimos 7 dias",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						className: "p-0 overflow-hidden",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-border/40",
							children: dayHistory.map(({ day, label, dayCal, dayWater, hasWorkout, habitsDone, morningDone, weight, hasMeals }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `flex items-center gap-3 px-4 py-3 ${day === date ? "bg-accent/5" : ""}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "w-16 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-xs font-medium ${day === date ? "text-accent" : "text-foreground"}`,
										children: label
									}), weight && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[10px] text-muted-foreground",
										children: [weight, "kg"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-1 flex-wrap gap-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DayBadge, {
											active: hasMeals,
											label: dayCal > 0 ? `${dayCal}kcal` : "—",
											icon: "🍽"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DayBadge, {
											active: dayWater >= targets.waterLiters,
											label: `${dayWater}L`,
											icon: "💧"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DayBadge, {
											active: hasWorkout,
											label: "treino",
											icon: "💪"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DayBadge, {
											active: morningDone > 0,
											label: `manhã ${morningDone}`,
											icon: "☀️"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DayBadge, {
											active: habitsDone === habits.length && habits.length > 0,
											label: `${habitsDone}/${habits.length} háb.`,
											icon: "✓"
										})
									]
								})]
							}, day))
						})
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: `Finanças — ${ym}`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] uppercase tracking-wider text-muted-foreground",
									children: "Renda"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									value: incomeValue || "",
									onChange: (e) => setIncome(ym, Number(e.target.value), savedValue),
									className: "mt-1 w-full border-b border-border bg-transparent py-1 text-sm outline-none focus:border-accent",
									placeholder: "0"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] uppercase tracking-wider text-muted-foreground",
									children: "Guardado"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									value: savedValue || "",
									onChange: (e) => setIncome(ym, incomeValue, Number(e.target.value)),
									className: "mt-1 w-full border-b border-border bg-transparent py-1 text-sm outline-none focus:border-accent",
									placeholder: "0"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4 flex items-center justify-between text-xs text-muted-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Meta ",
								targets.incomeSavePct,
								"% · R$ ",
								targetSave
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: savedValue >= targetSave && targetSave > 0 ? "text-accent" : "",
								children: [incomeValue ? Math.round(savedValue / incomeValue * 100) : 0, "%"]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2 h-1 overflow-hidden rounded bg-muted",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "h-full bg-accent transition-all",
								style: { width: `${Math.min(100, incomeValue ? savedValue / incomeValue * 100 : 0)}%` }
							})
						})
					] })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HealthDashboard, {})
			] })
		]
	});
}
function MetricChip({ icon, label, value, accent }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `flex flex-col items-center gap-1 rounded-xl border py-3 text-center transition-colors ${accent ? "border-accent/40 bg-accent/10 text-accent" : "border-border/60 text-muted-foreground"}`,
		children: [
			icon,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-[10px] uppercase tracking-wider",
				children: label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm font-medium text-foreground",
				children: value
			})
		]
	});
}
function GoalCard({ label, current, target, unit, icon }) {
	const pct = target > 0 ? Math.min(current / target * 100, 100) : 0;
	const over = current > target && target > 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-xl border border-border/60 bg-card p-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[10px] uppercase tracking-wider text-muted-foreground",
					children: label
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: over ? "text-destructive" : "text-muted-foreground",
					children: icon
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-xl font-medium",
				children: [current, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs text-muted-foreground ml-1",
					children: unit
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-[10px] text-muted-foreground",
				children: [
					"meta: ",
					target,
					unit
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-2 h-1 overflow-hidden rounded-full bg-muted",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `h-full rounded-full transition-all ${over ? "bg-destructive" : "bg-accent"}`,
					style: { width: `${pct}%` }
				})
			})
		]
	});
}
function DayBadge({ active, label, icon }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: `inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] ${active ? "bg-accent/15 text-accent" : "bg-muted/50 text-muted-foreground"}`,
		children: [
			icon,
			" ",
			label
		]
	});
}
//#endregion
export { Dashboard as component };
