import { i as __toESM } from "../_runtime.mjs";
import { n as require_jsx_runtime, r as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { o as todayKey, s as useStore } from "./store-DF1ZDt8K.mjs";
import { d as Sparkles, k as CircleCheck, m as Plus, o as Trash2, r as User, t as X, w as FileText, x as LoaderCircle } from "../_libs/lucide-react.mjs";
import { n as Card, r as Section, t as AppShell } from "./AppShell-DdKLX6Tl.mjs";
import { i as parseBioimpedancePdf, n as coachHealth } from "./groq-CTwOjHtr.mjs";
import { n as getDocument, t as GlobalWorkerOptions } from "../_libs/pdfjs-dist.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/health-D55wbNIG.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).href;
async function extractPdfText(file) {
	const arrayBuffer = await file.arrayBuffer();
	const pdf = await getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
	const pages = [];
	for (let i = 1; i <= pdf.numPages; i++) {
		const pageText = (await (await pdf.getPage(i)).getTextContent()).items.filter((item) => "str" in item).map((item) => item.str).join(" ");
		pages.push(pageText);
	}
	return pages.join("\n");
}
function HealthPage() {
	const date = todayKey();
	const weightLog = useStore((s) => s.weightLog);
	const medications = useStore((s) => s.medications);
	const medicationLog = useStore((s) => s.medicationLog);
	const bioimpedanceHistory = useStore((s) => s.bioimpedanceHistory);
	const calorieGoal = useStore((s) => s.calorieGoal);
	const meals = useStore((s) => s.meals);
	const water = useStore((s) => s.water);
	const workouts = useStore((s) => s.workouts);
	const profile = useStore((s) => s.profile);
	const updateProfile = useStore((s) => s.updateProfile);
	const logWeight = useStore((s) => s.logWeight);
	const toggleMedDose = useStore((s) => s.toggleMedDose);
	const addMedication = useStore((s) => s.addMedication);
	const removeMedication = useStore((s) => s.removeMedication);
	const addBioReading = useStore((s) => s.addBioReading);
	const removeBioReading = useStore((s) => s.removeBioReading);
	const setCalorieGoal = useStore((s) => s.setCalorieGoal);
	const [ageInput, setAgeInput] = (0, import_react.useState)(String(profile.age ?? ""));
	const [heightInput, setHeightInput] = (0, import_react.useState)(String(profile.heightCm ?? ""));
	const [weightInput, setWeightInput] = (0, import_react.useState)(String(weightLog[date] ?? ""));
	const [calorieGoalInput, setCalorieGoalInput] = (0, import_react.useState)(String(calorieGoal));
	const [showMedForm, setShowMedForm] = (0, import_react.useState)(false);
	const [newMed, setNewMed] = (0, import_react.useState)({
		name: "",
		dosage: "",
		timesPerDay: 1
	});
	const [showBioForm, setShowBioForm] = (0, import_react.useState)(false);
	const [aiReport, setAiReport] = (0, import_react.useState)(null);
	const [aiLoading, setAiLoading] = (0, import_react.useState)(false);
	const todayMeals = meals.filter((m) => m.date === date);
	const todayCalories = todayMeals.reduce((s, m) => s + m.calories, 0);
	const todayProtein = todayMeals.reduce((s, m) => s + m.protein, 0);
	const weekStart = /* @__PURE__ */ new Date();
	weekStart.setDate(weekStart.getDate() - weekStart.getDay());
	weekStart.setHours(0, 0, 0, 0);
	const trainedThisWeek = new Set(workouts.filter((w) => /* @__PURE__ */ new Date(w.date + "T00:00:00") >= weekStart).map((w) => w.date)).size;
	const sortedBio = [...bioimpedanceHistory].sort((a, b) => b.date.localeCompare(a.date));
	const latestBio = sortedBio[0];
	(0, import_react.useEffect)(() => {
		if (latestBio?.bmr && calorieGoal !== latestBio.bmr) {
			setCalorieGoal(latestBio.bmr);
			setCalorieGoalInput(String(latestBio.bmr));
		}
	}, [latestBio?.bmr]);
	const calorieDiff = todayCalories - calorieGoal;
	const calorieProgress = calorieGoal > 0 ? Math.min(todayCalories / calorieGoal * 100, 100) : 0;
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
				todayCalories,
				todayProtein,
				todayWater: water[date] ?? 0,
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
		title: "Saúde",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Meu Perfil",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 mb-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, { className: "h-4 w-4 text-accent" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] uppercase tracking-wider text-muted-foreground",
							children: "Dados pessoais"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "text-[11px] uppercase tracking-wider text-muted-foreground",
							children: "Idade"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-baseline gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								value: ageInput,
								onChange: (e) => setAgeInput(e.target.value),
								onBlur: () => {
									const v = parseInt(ageInput);
									if (!isNaN(v) && v > 0) updateProfile({ age: v });
								},
								placeholder: "—",
								className: "mt-1 w-full border-b border-border bg-transparent py-1.5 text-lg font-medium outline-none focus:border-accent"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-muted-foreground shrink-0",
								children: "anos"
							})]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "text-[11px] uppercase tracking-wider text-muted-foreground",
							children: "Altura"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-baseline gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								value: heightInput,
								onChange: (e) => setHeightInput(e.target.value),
								onBlur: () => {
									const v = parseInt(heightInput);
									if (!isNaN(v) && v > 0) updateProfile({ heightCm: v });
								},
								placeholder: "—",
								className: "mt-1 w-full border-b border-border bg-transparent py-1.5 text-lg font-medium outline-none focus:border-accent"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-muted-foreground shrink-0",
								children: "cm"
							})]
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "text-[11px] uppercase tracking-wider text-muted-foreground",
							children: "Sexo"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2 flex gap-2",
							children: ["masculino", "feminino"].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => updateProfile({ sex: s }),
								className: `flex-1 rounded-lg border py-2 text-xs font-medium capitalize transition-colors ${profile.sex === s ? "border-accent bg-accent/10 text-accent" : "border-border text-muted-foreground hover:border-accent/40"}`,
								children: s.charAt(0).toUpperCase() + s.slice(1)
							}, s))
						})]
					}),
					(profile.age || profile.heightCm || profile.sex) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-[10px] text-muted-foreground border-t border-border/40 pt-2",
						children: "Esses dados são usados para calcular o gasto calórico nos treinos."
					})
				] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Peso corporal",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-end justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mb-1 text-[11px] uppercase tracking-wider text-muted-foreground",
						children: "Hoje"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							step: "0.1",
							value: weightInput,
							onChange: (e) => setWeightInput(e.target.value),
							onBlur: () => {
								const kg = parseFloat(weightInput);
								if (!isNaN(kg) && kg > 0) logWeight(date, kg);
							},
							placeholder: "—",
							className: "w-24 border-b border-border bg-transparent text-3xl font-medium outline-none focus:border-accent"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-sm text-muted-foreground",
							children: "kg"
						})]
					})] }), latestBio && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-right",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] uppercase tracking-wider text-muted-foreground",
								children: "Última bio"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-0.5 text-lg font-medium",
								children: [latestBio.weight, " kg"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] text-muted-foreground",
								children: latestBio.date
							})
						]
					})]
				}), Object.keys(weightLog).length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 space-y-1 border-t border-border/40 pt-3",
					children: Object.entries(weightLog).sort(([a], [b]) => b.localeCompare(a)).slice(0, 7).map(([d, kg]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-muted-foreground",
							children: d
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: d === date ? "font-medium text-accent" : "",
							children: [kg, " kg"]
						})]
					}, d))
				})] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Calorias",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mb-1 text-[11px] uppercase tracking-wider text-muted-foreground",
						children: ["Meta diária ", latestBio?.bmr ? "(TMB)" : ""]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							value: calorieGoalInput,
							onChange: (e) => setCalorieGoalInput(e.target.value),
							onBlur: () => {
								const kcal = parseInt(calorieGoalInput);
								if (!isNaN(kcal) && kcal > 0) setCalorieGoal(kcal);
							},
							className: "w-20 border-b border-border bg-transparent text-2xl font-medium outline-none focus:border-accent"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-sm text-muted-foreground",
							children: "kcal"
						})]
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-right",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mb-1 text-[11px] uppercase tracking-wider text-muted-foreground",
								children: "Consumido hoje"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-2xl font-medium",
								children: todayCalories
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: "kcal"
							})
						]
					})]
				}), calorieGoal > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 space-y-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-2 overflow-hidden rounded-full bg-muted",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `h-full rounded-full transition-all ${calorieDiff > 0 ? "bg-destructive" : "bg-accent"}`,
								style: { width: `${calorieProgress}%` }
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between text-xs text-muted-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [Math.round(calorieProgress), "% da meta"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: calorieDiff > 0 ? "text-destructive" : "text-accent",
								children: [calorieDiff > 0 ? `+${calorieDiff}` : calorieDiff, " kcal"]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-4 border-t border-border/40 pt-3 text-xs text-muted-foreground",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Proteína: ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-medium text-foreground",
									children: [todayProtein, "g"]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Água: ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-medium text-foreground",
									children: [water[date] ?? 0, "L"]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Treinos: ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-medium text-foreground",
									children: [trainedThisWeek, "/sem"]
								})] })
							]
						})
					]
				})] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Section, {
				title: "Bioimpedância",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => setShowBioForm(true),
					className: "flex items-center gap-1 text-[11px] uppercase tracking-wider text-accent hover:opacity-80",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3 w-3" }), " Adicionar"]
				}),
				children: [latestBio ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-3 flex items-start justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] uppercase tracking-wider text-muted-foreground",
							children: "Último exame"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-sm font-medium",
							children: latestBio.date
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => removeBioReading(latestBio.id),
							className: "text-muted-foreground hover:text-destructive",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-3 gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioStat, {
								label: "Peso",
								value: `${latestBio.weight}kg`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioStat, {
								label: "Músculo",
								value: `${latestBio.muscleKg}kg`,
								accent: true
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioStat, {
								label: "Gordura",
								value: `${latestBio.fatPct}%`
							}),
							latestBio.fatKg !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioStat, {
								label: "Gord. (kg)",
								value: `${latestBio.fatKg}kg`
							}),
							latestBio.bmr !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioStat, {
								label: "TMB",
								value: `${latestBio.bmr}kcal`
							}),
							latestBio.visceralFat !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioStat, {
								label: "G. Visceral",
								value: String(latestBio.visceralFat)
							}),
							latestBio.waterPct !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioStat, {
								label: "% Água",
								value: `${latestBio.waterPct}%`
							}),
							latestBio.bmi !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioStat, {
								label: "IMC",
								value: String(latestBio.bmi)
							})
						]
					}),
					latestBio.notes && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 border-t border-border/40 pt-3 text-xs text-muted-foreground",
						children: latestBio.notes
					})
				] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => setShowBioForm(true),
					className: "flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 py-8 text-sm text-muted-foreground hover:text-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), " Inserir dados de bioimpedância"]
				}), sortedBio.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-2 space-y-2",
					children: sortedBio.slice(1).map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between rounded-xl border border-border/40 px-4 py-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: r.date
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [r.weight, "kg"] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-accent",
										children: [r.muscleKg, "kg músculo"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [r.fatPct, "% gord."] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => removeBioReading(r.id),
								className: "text-muted-foreground hover:text-destructive",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3 w-3" })
							})
						]
					}, r.id))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Section, {
				title: "Medicação",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => setShowMedForm((v) => !v),
					className: "flex items-center gap-1 text-[11px] uppercase tracking-wider text-accent hover:opacity-80",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3 w-3" }), " Nova"]
				}),
				children: [showMedForm && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					className: "mb-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: newMed.name,
								onChange: (e) => setNewMed({
									...newMed,
									name: e.target.value
								}),
								placeholder: "Nome do medicamento",
								autoFocus: true,
								className: "w-full border-b border-border bg-transparent py-1 text-sm outline-none focus:border-accent"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: newMed.dosage,
									onChange: (e) => setNewMed({
										...newMed,
										dosage: e.target.value
									}),
									placeholder: "Dosagem (ex: 500mg)",
									className: "flex-1 border-b border-border bg-transparent py-1 text-sm outline-none focus:border-accent"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: newMed.timesPerDay,
									onChange: (e) => setNewMed({
										...newMed,
										timesPerDay: Number(e.target.value)
									}),
									className: "border-b border-border bg-background py-1 text-sm outline-none focus:border-accent",
									children: [
										1,
										2,
										3,
										4
									].map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: n,
										children: [n, "x/dia"]
									}, n))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => {
										if (!newMed.name.trim()) return;
										addMedication({
											name: newMed.name.trim(),
											dosage: newMed.dosage.trim(),
											timesPerDay: newMed.timesPerDay
										});
										setNewMed({
											name: "",
											dosage: "",
											timesPerDay: 1
										});
										setShowMedForm(false);
									},
									className: "flex-1 rounded-md bg-accent py-2 text-xs font-medium uppercase tracking-wider text-accent-foreground",
									children: "Salvar"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => setShowMedForm(false),
									className: "rounded-md border border-border px-4 py-2 text-xs text-muted-foreground",
									children: "Cancelar"
								})]
							})
						]
					})
				}), medications.length === 0 && !showMedForm ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "py-2 text-center text-sm text-muted-foreground",
					children: "Nenhum medicamento cadastrado."
				}) }) : medications.map((med) => {
					const doses = medicationLog[date]?.[med.id] ?? Array(med.timesPerDay).fill(false);
					const doneCount = doses.filter(Boolean).length;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-medium",
										children: med.name
									}), med.dosage && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "rounded-full border border-border/60 px-2 py-0.5 text-[10px] text-muted-foreground",
										children: med.dosage
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-0.5 text-xs text-muted-foreground",
									children: [
										doneCount,
										"/",
										med.timesPerDay,
										" doses hoje"
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-2 flex gap-2",
									children: Array.from({ length: med.timesPerDay }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => toggleMedDose(date, med.id, i),
										className: `flex h-8 w-8 items-center justify-center rounded-full border text-xs font-medium transition-colors ${doses[i] ? "border-accent bg-accent text-accent-foreground" : "border-border text-muted-foreground hover:border-accent/60"}`,
										children: i + 1
									}, i))
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => removeMedication(med.id),
							className: "ml-3 text-muted-foreground hover:text-destructive",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
						})]
					}) }, med.id);
				})]
			}),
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
						children: "Analisa peso, calorias, proteína, hidratação, treinos e bioimpedância para um diagnóstico completo do seu dia."
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: handleAiCoach,
						disabled: aiLoading,
						className: "flex w-full items-center justify-center gap-2 rounded-xl border border-accent/30 bg-accent/10 py-3 text-sm font-medium text-accent disabled:opacity-60",
						children: [aiLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4" }), aiLoading ? "Analisando…" : "Consultar coach IA"]
					})]
				}) })
			}),
			showBioForm && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioForm, {
				onClose: () => setShowBioForm(false),
				onSave: (data) => {
					addBioReading(data);
					setShowBioForm(false);
				},
				defaultDate: date
			})
		]
	});
}
function BioStat({ label, value, accent }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-[10px] uppercase tracking-wider text-muted-foreground",
		children: label
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: `mt-0.5 text-sm font-medium ${accent ? "text-accent" : ""}`,
		children: value
	})] });
}
function BioForm({ onClose, onSave, defaultDate }) {
	const fileRef = (0, import_react.useRef)(null);
	const [form, setForm] = (0, import_react.useState)({
		date: defaultDate,
		weight: "",
		muscleKg: "",
		fatPct: "",
		fatKg: "",
		waterPct: "",
		visceralFat: "",
		bmr: "",
		bmi: "",
		notes: ""
	});
	const [pdfStatus, setPdfStatus] = (0, import_react.useState)("idle");
	const [pdfFileName, setPdfFileName] = (0, import_react.useState)(null);
	const field = (key) => (e) => setForm((prev) => ({
		...prev,
		[key]: e.target.value
	}));
	const handlePdfChange = async (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		setPdfFileName(file.name);
		setPdfStatus("reading");
		try {
			const text = await extractPdfText(file);
			setPdfStatus("parsing");
			const data = await parseBioimpedancePdf(text);
			setForm((prev) => ({
				...prev,
				date: data.date ?? prev.date,
				weight: data.weight != null ? String(data.weight) : prev.weight,
				muscleKg: data.muscleKg != null ? String(data.muscleKg) : prev.muscleKg,
				fatPct: data.fatPct != null ? String(data.fatPct) : prev.fatPct,
				fatKg: data.fatKg != null ? String(data.fatKg) : prev.fatKg,
				waterPct: data.waterPct != null ? String(data.waterPct) : prev.waterPct,
				visceralFat: data.visceralFat != null ? String(data.visceralFat) : prev.visceralFat,
				bmr: data.bmr != null ? String(data.bmr) : prev.bmr,
				bmi: data.bmi != null ? String(data.bmi) : prev.bmi
			}));
			setPdfStatus("done");
		} catch {
			setPdfStatus("error");
		}
		e.target.value = "";
	};
	const canSave = form.weight && form.muscleKg && form.fatPct;
	const handleSave = () => {
		if (!canSave) return;
		onSave({
			date: form.date,
			weight: parseFloat(form.weight),
			muscleKg: parseFloat(form.muscleKg),
			fatPct: parseFloat(form.fatPct),
			fatKg: form.fatKg ? parseFloat(form.fatKg) : Math.round(parseFloat(form.weight) * parseFloat(form.fatPct) / 100 * 10) / 10,
			waterPct: form.waterPct ? parseFloat(form.waterPct) : void 0,
			visceralFat: form.visceralFat ? parseFloat(form.visceralFat) : void 0,
			bmr: form.bmr ? parseFloat(form.bmr) : void 0,
			bmi: form.bmi ? parseFloat(form.bmi) : void 0,
			notes: form.notes || void 0
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-border bg-background",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between border-b border-border px-5 py-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[10px] uppercase tracking-[0.2em] text-muted-foreground",
						children: "Bioimpedância"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-base font-medium",
						children: "Inserir exame"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: onClose,
						className: "text-muted-foreground hover:text-foreground",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 overflow-y-auto p-5 space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mb-2 text-[10px] uppercase tracking-wider text-muted-foreground",
								children: "Leitura automática por PDF"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								ref: fileRef,
								type: "file",
								accept: ".pdf",
								className: "hidden",
								onChange: handlePdfChange
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => fileRef.current?.click(),
								disabled: pdfStatus === "reading" || pdfStatus === "parsing",
								className: `flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-sm transition-colors disabled:opacity-60 ${pdfStatus === "done" ? "border-accent/40 bg-accent/10 text-accent" : pdfStatus === "error" ? "border-destructive/40 bg-destructive/10 text-destructive" : "border-border/60 text-muted-foreground hover:border-accent/50 hover:text-foreground"}`,
								children: [
									pdfStatus === "reading" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin" }), " Lendo PDF…"] }),
									pdfStatus === "parsing" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin" }), " IA extraindo dados…"] }),
									pdfStatus === "done" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4" }),
										" ",
										pdfFileName,
										" · dados preenchidos"
									] }),
									pdfStatus === "error" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-4 w-4" }), " Erro ao ler PDF — tente outro arquivo"] }),
									pdfStatus === "idle" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-4 w-4" }), " Importar PDF do exame"] })
								]
							}),
							pdfStatus === "done" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-[11px] text-muted-foreground",
								children: "Confira os campos abaixo e corrija se necessário antes de salvar."
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioField, {
							label: "Data do exame",
							type: "date",
							value: form.date,
							onChange: field("date")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-3 text-[10px] uppercase tracking-wider text-muted-foreground",
							children: "Dados principais *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioField, {
									label: "Peso total (kg)",
									type: "number",
									value: form.weight,
									onChange: field("weight")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioField, {
									label: "Massa muscular (kg)",
									type: "number",
									value: form.muscleKg,
									onChange: field("muscleKg")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioField, {
									label: "% Gordura",
									type: "number",
									value: form.fatPct,
									onChange: field("fatPct")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioField, {
									label: "Gordura (kg)",
									type: "number",
									value: form.fatKg,
									onChange: field("fatKg")
								})
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-3 text-[10px] uppercase tracking-wider text-muted-foreground",
							children: "Dados opcionais"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioField, {
									label: "% Água",
									type: "number",
									value: form.waterPct,
									onChange: field("waterPct")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioField, {
									label: "Gordura visceral",
									type: "number",
									value: form.visceralFat,
									onChange: field("visceralFat")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioField, {
									label: "TMB (kcal)",
									type: "number",
									value: form.bmr,
									onChange: field("bmr")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BioField, {
									label: "IMC",
									type: "number",
									value: form.bmi,
									onChange: field("bmi")
								})
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "text-[11px] uppercase tracking-wider text-muted-foreground",
							children: "Observações / condições médicas"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							value: form.notes,
							onChange: field("notes"),
							placeholder: "Ex: uso de ozempic, histórico de lesão, restrições...",
							rows: 3,
							className: "mt-1 w-full resize-none rounded-md border border-border bg-transparent p-2 text-sm outline-none focus:border-accent"
						})] })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: handleSave,
						disabled: !canSave,
						className: "w-full rounded-xl bg-accent py-3 text-sm font-medium uppercase tracking-wider text-accent-foreground disabled:opacity-30",
						children: "Salvar exame"
					})
				})
			]
		})
	});
}
function BioField({ label, type, value, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
		className: "text-[11px] uppercase tracking-wider text-muted-foreground",
		children: label
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
		type,
		step: "0.1",
		value,
		onChange,
		className: "mt-1 w-full border-b border-border bg-transparent py-1.5 text-sm outline-none focus:border-accent"
	})] });
}
//#endregion
export { HealthPage as component };
