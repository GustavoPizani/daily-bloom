import { i as __toESM } from "../_runtime.mjs";
import { t as useShallow } from "../_libs/zustand.mjs";
import { n as require_jsx_runtime, r as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { o as todayKey, s as useStore } from "./store-DdJzMpk5.mjs";
import { O as Check, f as Plus, t as X } from "../_libs/lucide-react.mjs";
import { n as Card, r as Section, t as AppShell } from "./AppShell-CvAYlUvv.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/morning-C4unVJWQ.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function MorningPage() {
	const date = todayKey();
	const log = useStore((s) => s.morning[date]);
	const checklist = useStore(useShallow((s) => s.morningChecklist.filter((m) => !m.paused)));
	const targets = useStore((s) => s.targets);
	const setTime = useStore((s) => s.setMorningTime);
	const toggle = useStore((s) => s.toggleMorning);
	const add = useStore((s) => s.addMorningItem);
	const remove = useStore((s) => s.removeMorningItem);
	const [item, setItem] = (0, import_react.useState)("");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: "Rotina matinal",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
			title: "Sono",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] uppercase tracking-wider text-muted-foreground",
							children: "Dormi às"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "time",
							value: log?.sleep ?? "",
							onChange: (e) => setTime(date, "sleep", e.target.value),
							className: "mt-1 w-full border-b border-border bg-transparent py-1 text-base outline-none focus:border-accent"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "mt-1 block text-[10px] uppercase tracking-wider text-muted-foreground",
							children: ["Meta ≤ ", targets.sleepBy]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] uppercase tracking-wider text-muted-foreground",
							children: "Acordei às"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "time",
							value: log?.wake ?? "",
							onChange: (e) => setTime(date, "wake", e.target.value),
							className: "mt-1 w-full border-b border-border bg-transparent py-1 text-base outline-none focus:border-accent"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "mt-1 block text-[10px] uppercase tracking-wider text-muted-foreground",
							children: ["Meta < ", targets.wakeBy]
						})
					]
				})]
			}) })
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Section, {
			title: "Checklist da manhã",
			children: [checklist.map((m) => {
				const done = log?.checks[m.id];
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "flex items-center gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => toggle(m.id, date),
							className: `flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border ${done ? "border-accent bg-accent" : "border-border"}`,
							children: done && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
								className: "h-3.5 w-3.5 text-accent-foreground",
								strokeWidth: 2.5
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `flex-1 text-sm ${done ? "text-muted-foreground line-through" : ""}`,
							children: m.title
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => remove(m.id),
							className: "text-muted-foreground hover:text-destructive",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
						})
					]
				}, m.id);
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: (e) => {
					e.preventDefault();
					if (!item.trim()) return;
					add(item.trim());
					setItem("");
				},
				className: "flex items-center gap-2 rounded-xl border border-dashed border-border/70 px-4 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					value: item,
					onChange: (e) => setItem(e.target.value),
					placeholder: "Adicionar item",
					className: "flex-1 bg-transparent text-sm outline-none"
				})]
			})]
		})]
	});
}
//#endregion
export { MorningPage as component };
