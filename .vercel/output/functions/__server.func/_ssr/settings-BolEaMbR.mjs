import { i as __toESM } from "../_runtime.mjs";
import { n as require_jsx_runtime, r as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { s as useStore } from "./store-DdJzMpk5.mjs";
import { _ as LogOut, f as Plus, g as Pause, i as Trash2, p as Play } from "../_libs/lucide-react.mjs";
import { n as Card, r as Section, t as AppShell } from "./AppShell-CvAYlUvv.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/settings-BolEaMbR.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function SettingsPage() {
	const user = useStore((s) => s.user);
	const logout = useStore((s) => s.logout);
	const targets = useStore((s) => s.targets);
	const updateTargets = useStore((s) => s.updateTargets);
	const todos = useStore((s) => s.todos);
	const habits = useStore((s) => s.habits);
	const morning = useStore((s) => s.morningChecklist);
	const rules = useStore((s) => s.foodRules);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: "Ajustes",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Conta",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm",
						children: user?.email ?? "—"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-xs text-muted-foreground",
						children: "Sessão local"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: logout,
						className: "flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "h-3.5 w-3.5" }), " Sair"]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Parâmetros do desafio",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumberField, {
							label: "% da renda para guardar",
							value: targets.incomeSavePct,
							onChange: (v) => updateTargets({ incomeSavePct: v })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TimeField, {
							label: "Dormir até",
							value: targets.sleepBy,
							onChange: (v) => updateTargets({ sleepBy: v })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TimeField, {
							label: "Acordar antes de",
							value: targets.wakeBy,
							onChange: (v) => updateTargets({ wakeBy: v })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumberField, {
							label: "Meta de água (L)",
							value: targets.waterLiters,
							step: .5,
							onChange: (v) => updateTargets({ waterLiters: v })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumberField, {
							label: "Fast food: 1x a cada N dias",
							value: targets.fastFoodEveryNDays,
							onChange: (v) => updateTargets({ fastFoodEveryNDays: v })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumberField, {
							label: "Treinos por semana",
							value: targets.trainPerWeek,
							onChange: (v) => updateTargets({ trainPerWeek: v })
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "To-dos fixos",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditableList, {
					items: todos.map((t) => ({
						id: t.id,
						label: t.title,
						paused: t.paused
					})),
					onPause: (id) => useStore.getState().updateTodo(id, { paused: !todos.find((t) => t.id === id)?.paused }),
					onRemove: (id) => useStore.getState().removeTodo(id),
					onAdd: (label) => useStore.getState().addTodo({ title: label }),
					onRename: (id, label) => useStore.getState().updateTodo(id, { title: label })
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Hábitos",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditableList, {
					items: habits.map((h) => ({
						id: h.id,
						label: h.title,
						paused: h.paused
					})),
					onPause: (id) => useStore.getState().updateHabit(id, { paused: !habits.find((h) => h.id === id)?.paused }),
					onRemove: (id) => useStore.getState().removeHabit(id),
					onAdd: (label) => useStore.getState().addHabit(label),
					onRename: (id, label) => useStore.getState().updateHabit(id, { title: label })
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Checklist matinal",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditableList, {
					items: morning.map((m) => ({
						id: m.id,
						label: m.title,
						paused: m.paused
					})),
					onPause: (id) => useStore.getState().updateMorningItem(id, { paused: !morning.find((m) => m.id === id)?.paused }),
					onRemove: (id) => useStore.getState().removeMorningItem(id),
					onAdd: (label) => useStore.getState().addMorningItem(label),
					onRename: (id, label) => useStore.getState().updateMorningItem(id, { title: label })
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Regras de alimentação",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditableList, {
					items: rules.map((r) => ({
						id: r.id,
						label: r.title,
						paused: r.paused
					})),
					onPause: (id) => useStore.getState().updateFoodRule(id, { paused: !rules.find((r) => r.id === id)?.paused }),
					onRemove: (id) => useStore.getState().removeFoodRule(id),
					onAdd: (label) => useStore.getState().addFoodRule(label),
					onRename: (id, label) => useStore.getState().updateFoodRule(id, { title: label })
				})
			})
		]
	});
}
function NumberField({ label, value, onChange, step = 1 }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "flex items-center justify-between gap-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-sm",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			type: "number",
			step,
			value,
			onChange: (e) => onChange(Number(e.target.value)),
			className: "w-24 border-b border-border bg-transparent py-1 text-right text-sm outline-none focus:border-accent"
		})]
	});
}
function TimeField({ label, value, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "flex items-center justify-between gap-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-sm",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			type: "time",
			value,
			onChange: (e) => onChange(e.target.value),
			className: "w-28 border-b border-border bg-transparent py-1 text-right text-sm outline-none focus:border-accent"
		})]
	});
}
function EditableList({ items, onPause, onRemove, onAdd, onRename }) {
	const [draft, setDraft] = (0, import_react.useState)("");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [items.map((it) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		className: "flex items-center gap-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				value: it.label,
				onChange: (e) => onRename(it.id, e.target.value),
				className: `flex-1 bg-transparent text-sm outline-none ${it.paused ? "text-muted-foreground line-through" : ""}`
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: () => onPause(it.id),
				className: "text-muted-foreground hover:text-foreground",
				"aria-label": "Pausar",
				children: it.paused ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "h-4 w-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "h-4 w-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: () => onRemove(it.id),
				className: "text-muted-foreground hover:text-destructive",
				"aria-label": "Remover",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-4 w-4" })
			})
		]
	}, it.id)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		onSubmit: (e) => {
			e.preventDefault();
			if (!draft.trim()) return;
			onAdd(draft.trim());
			setDraft("");
		},
		className: "flex items-center gap-2 rounded-xl border border-dashed border-border/70 px-4 py-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			value: draft,
			onChange: (e) => setDraft(e.target.value),
			placeholder: "Adicionar",
			className: "flex-1 bg-transparent text-sm outline-none"
		})]
	})] });
}
//#endregion
export { SettingsPage as component };
