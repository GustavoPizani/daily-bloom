import { i as __toESM } from "../_runtime.mjs";
import { t as useShallow } from "../_libs/zustand.mjs";
import { n as require_jsx_runtime, r as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { o as todayKey, s as useStore } from "./store-DF1ZDt8K.mjs";
import { D as Droplet, d as Sparkles, g as Pizza, m as Plus, t as X, x as LoaderCircle } from "../_libs/lucide-react.mjs";
import { n as Card, r as Section, t as AppShell } from "./AppShell-DdKLX6Tl.mjs";
import { r as estimateMacros, t as analyzeDiet } from "./groq-CTwOjHtr.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/food-B6fOSWQH.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function FoodPage() {
	const date = todayKey();
	const meals = useStore(useShallow((s) => s.meals.filter((m) => m.date === date)));
	const water = useStore((s) => s.water[date] ?? 0);
	const fastFood = useStore((s) => s.fastFood);
	const rules = useStore(useShallow((s) => s.foodRules.filter((r) => !r.paused)));
	const targets = useStore((s) => s.targets);
	const addMeal = useStore((s) => s.addMeal);
	const removeMeal = useStore((s) => s.removeMeal);
	const addWater = useStore((s) => s.addWater);
	const logFF = useStore((s) => s.logFastFood);
	const [form, setForm] = (0, import_react.useState)({
		name: "",
		calories: "",
		protein: "",
		carbs: "",
		fat: ""
	});
	const [aiLoading, setAiLoading] = (0, import_react.useState)(false);
	const [aiError, setAiError] = (0, import_react.useState)(null);
	const [analysis, setAnalysis] = (0, import_react.useState)(null);
	const [analysisLoading, setAnalysisLoading] = (0, import_react.useState)(false);
	const totals = meals.reduce((acc, m) => ({
		cal: acc.cal + m.calories,
		p: acc.p + m.protein,
		c: acc.c + m.carbs,
		f: acc.f + m.fat
	}), {
		cal: 0,
		p: 0,
		c: 0,
		f: 0
	});
	const lastFF = fastFood[fastFood.length - 1];
	const daysSinceFF = lastFF ? Math.floor((Date.now() - new Date(lastFF).getTime()) / 864e5) : null;
	const ffAlert = daysSinceFF !== null && daysSinceFF < targets.fastFoodEveryNDays;
	const handleAiMacros = async () => {
		if (!form.name.trim()) return;
		setAiLoading(true);
		setAiError(null);
		try {
			const result = await estimateMacros(form.name.trim());
			setForm((f) => ({
				...f,
				calories: String(result.calories),
				protein: String(result.protein),
				carbs: String(result.carbs),
				fat: String(result.fat)
			}));
		} catch {
			setAiError("Não foi possível estimar. Preencha manualmente.");
		} finally {
			setAiLoading(false);
		}
	};
	const handleAnalysis = async () => {
		if (meals.length === 0) return;
		setAnalysisLoading(true);
		setAnalysis(null);
		try {
			setAnalysis(await analyzeDiet(meals, totals));
		} catch {
			setAnalysis("Não foi possível gerar a análise agora.");
		} finally {
			setAnalysisLoading(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: "Alimentação",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Resumo de hoje",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-4 gap-3 text-center",
					children: [
						{
							label: "Kcal",
							value: totals.cal
						},
						{
							label: "Prot",
							value: `${totals.p}g`
						},
						{
							label: "Carb",
							value: `${totals.c}g`
						},
						{
							label: "Gord",
							value: `${totals.f}g`
						}
					].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[10px] uppercase tracking-wider text-muted-foreground",
						children: s.label
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-lg font-medium",
						children: s.value
					})] }, s.label))
				}), meals.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 border-t border-border pt-4",
					children: analysis ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs leading-relaxed text-muted-foreground",
							children: analysis
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setAnalysis(null),
							className: "text-[10px] uppercase tracking-wider text-muted-foreground underline-offset-2 hover:underline",
							children: "Fechar"
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: handleAnalysis,
						disabled: analysisLoading,
						className: "flex w-full items-center justify-center gap-1.5 text-[11px] uppercase tracking-wider text-accent disabled:opacity-60",
						children: [analysisLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-3.5 w-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-3.5 w-3.5" }), analysisLoading ? "Analisando…" : "Análise nutricional IA"]
					})
				})] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Section, {
				title: "Refeições",
				children: [meals.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm",
						children: m.name
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-0.5 text-xs text-muted-foreground",
						children: [
							m.calories,
							" kcal · P ",
							m.protein,
							"g · C ",
							m.carbs,
							"g · G ",
							m.fat,
							"g"
						]
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => removeMeal(m.id),
						className: "text-muted-foreground hover:text-destructive",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
					})]
				}, m.id)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => {
						e.preventDefault();
						if (!form.name.trim()) return;
						addMeal({
							date,
							name: form.name.trim(),
							calories: Number(form.calories) || 0,
							protein: Number(form.protein) || 0,
							carbs: Number(form.carbs) || 0,
							fat: Number(form.fat) || 0
						});
						setForm({
							name: "",
							calories: "",
							protein: "",
							carbs: "",
							fat: ""
						});
						setAiError(null);
					},
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: form.name,
								onChange: (e) => setForm({
									...form,
									name: e.target.value
								}),
								placeholder: "Nome da refeição",
								className: "flex-1 border-b border-border bg-transparent py-1 text-sm outline-none focus:border-accent"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleAiMacros,
								disabled: aiLoading || !form.name.trim(),
								title: "Estimar macros com IA",
								className: "flex shrink-0 items-center gap-1 rounded-md border border-accent px-2 py-1 text-[10px] uppercase tracking-wider text-accent disabled:opacity-40",
								children: [aiLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-3 w-3 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-3 w-3" }), "IA"]
							})]
						}),
						aiError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-destructive",
							children: aiError
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-4 gap-2",
							children: [
								"calories",
								"protein",
								"carbs",
								"fat"
							].map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								value: form[k],
								onChange: (e) => setForm({
									...form,
									[k]: e.target.value
								}),
								placeholder: k === "calories" ? "kcal" : k === "protein" ? "P" : k === "carbs" ? "C" : "G",
								className: "border-b border-border bg-transparent py-1 text-center text-sm outline-none focus:border-accent"
							}, k))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "submit",
							className: "flex w-full items-center justify-center gap-1.5 rounded-md border border-border py-2 text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), " Adicionar"]
						})
					]
				}) })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Regras da alimentação",
				children: rules.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm",
					children: r.title
				}) }, r.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Água",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Droplet, {
									className: "h-4 w-4 text-accent",
									strokeWidth: 1.5
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-2xl font-medium",
									children: [water.toFixed(1), "L"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs text-muted-foreground",
									children: [
										"/ ",
										targets.waterLiters,
										"L"
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => addWater(date, -.25),
							className: "rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground",
							children: "−250ml"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 h-1 overflow-hidden rounded bg-muted",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-full bg-accent transition-all",
							style: { width: `${Math.min(100, water / targets.waterLiters * 100)}%` }
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "mt-3 flex gap-2 border-t border-border/40 pt-3",
						onSubmit: (e) => {
							e.preventDefault();
							const input = e.currentTarget.elements.namedItem("waterMl");
							const ml = parseInt(input.value);
							if (!isNaN(ml) && ml > 0) {
								addWater(date, ml / 1e3);
								input.value = "";
							}
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							name: "waterMl",
							type: "number",
							inputMode: "numeric",
							placeholder: "ml",
							className: "flex-1 rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none focus:border-accent placeholder:text-muted-foreground"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							className: "rounded-lg bg-accent px-4 py-2 text-xs font-medium text-accent-foreground",
							children: "Adicionar"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2 flex gap-1.5",
						children: [
							200,
							300,
							500,
							750
						].map((ml) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => addWater(date, ml / 1e3),
							className: "flex-1 rounded-md border border-border/60 py-1.5 text-[11px] text-muted-foreground hover:border-accent/50 hover:text-foreground",
							children: [ml, "ml"]
						}, ml))
					})
				] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Fast food",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pizza, {
								className: "h-4 w-4 text-muted-foreground",
								strokeWidth: 1.5
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-sm",
								children: [
									"Limite: 1x a cada ",
									targets.fastFoodEveryNDays,
									" dias"
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-xs text-muted-foreground",
							children: daysSinceFF === null ? "Sem registro ainda." : `Última vez há ${daysSinceFF} dia(s).`
						}),
						ffAlert && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-xs text-destructive",
							children: "Abaixo do intervalo recomendado."
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => logFF(date),
						className: "shrink-0 rounded-md border border-border px-3 py-1.5 text-xs",
						children: "Registrar"
					})]
				}) })
			})
		]
	});
}
//#endregion
export { FoodPage as component };
