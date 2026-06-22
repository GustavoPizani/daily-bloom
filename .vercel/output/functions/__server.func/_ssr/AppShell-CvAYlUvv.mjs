import { i as __toESM } from "../_runtime.mjs";
import { n as require_jsx_runtime, r as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { a as supabase, s as useStore } from "./store-DdJzMpk5.mjs";
import { _ as useNavigate, g as Link, l as useRouterState } from "../_libs/@tanstack/react-router+[...].mjs";
import { S as Dumbbell, b as Heart, k as Apple, s as Sunrise, u as Settings, y as House } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/AppShell-CvAYlUvv.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var tabs = [
	{
		to: "/",
		label: "Hoje",
		icon: House
	},
	{
		to: "/morning",
		label: "Manhã",
		icon: Sunrise
	},
	{
		to: "/food",
		label: "Comida",
		icon: Apple
	},
	{
		to: "/workout",
		label: "Treino",
		icon: Dumbbell
	},
	{
		to: "/health",
		label: "Saúde",
		icon: Heart
	}
];
function AppShell({ title, children }) {
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	const user = useStore((s) => s.user);
	const sessionLoaded = useStore((s) => s.sessionLoaded);
	const navigate = useNavigate();
	(0, import_react.useEffect)(() => {
		if (sessionLoaded && !user) navigate({ to: "/auth" });
	}, [
		sessionLoaded,
		user,
		navigate
	]);
	if (!sessionLoaded || !user) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "min-h-screen bg-background" });
	if (user.forcePasswordChange) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ForcePasswordChange, {});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-background text-foreground flex flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex h-14 max-w-xl items-center justify-between px-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-[15px] font-medium tracking-tight",
						children: title
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] uppercase tracking-[0.18em] text-muted-foreground",
							children: "6M Challenge"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/settings",
							className: `text-muted-foreground transition-colors hover:text-foreground ${pathname === "/settings" ? "text-accent" : ""}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings, {
								className: "h-4 w-4",
								strokeWidth: 1.5
							})
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "mx-auto w-full max-w-xl flex-1 px-5 pt-5 pb-28",
				children
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				className: "fixed inset-x-0 bottom-0 z-30 border-t border-border/60 bg-background/95 backdrop-blur pb-[env(safe-area-inset-bottom)]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mx-auto flex max-w-xl items-stretch justify-between px-2",
					children: tabs.map((t) => {
						const active = pathname === t.to;
						const Icon = t.icon;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: t.to,
							className: `flex flex-1 flex-col items-center gap-1 py-3 text-[10px] uppercase tracking-[0.12em] transition-colors ${active ? "text-accent" : "text-muted-foreground hover:text-foreground"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
								className: "h-[18px] w-[18px]",
								strokeWidth: 1.5
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.label })]
						}, t.to);
					})
				})
			})
		]
	});
}
function Section({ title, action, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "mb-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-3 flex items-end justify-between",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground",
				children: title
			}), action]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-2",
			children
		})]
	});
}
function Card({ children, className = "" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `rounded-xl border border-border/60 bg-card p-4 ${className}`,
		children
	});
}
function ForcePasswordChange() {
	const [password, setPassword] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const handleSubmit = async (e) => {
		e.preventDefault();
		if (password.length < 6) {
			setError("A senha deve ter no mínimo 6 caracteres.");
			return;
		}
		setError(null);
		setBusy(true);
		const { error: err } = await supabase.auth.updateUser({
			password,
			data: { force_password_change: false }
		});
		setBusy(false);
		if (err) setError(err.message);
		else window.location.reload();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen bg-background text-foreground flex flex-col",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-10",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mb-6 inline-flex h-10 w-10 items-center justify-center rounded-md border border-border/70",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-accent text-lg",
							children: "△"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] uppercase tracking-[0.22em] text-muted-foreground",
						children: "Nordic"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-2 text-2xl font-medium tracking-tight",
						children: "Definir senha"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted-foreground",
						children: "Como este é o seu primeiro acesso, defina uma nova senha para continuar."
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleSubmit,
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-[11px] uppercase tracking-[0.18em] text-muted-foreground",
						children: "Nova Senha"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "password",
						autoComplete: "new-password",
						required: true,
						minLength: 6,
						value: password,
						onChange: (e) => setPassword(e.target.value),
						className: "mt-2 w-full border-b border-border bg-transparent py-2 text-base outline-none transition-colors focus:border-accent",
						placeholder: "••••••••"
					})] }),
					error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-destructive",
						children: error
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						disabled: busy,
						className: "mt-6 w-full rounded-md bg-accent py-3 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-60",
						children: busy ? "Salvando…" : "Salvar nova senha e entrar"
					})
				]
			})]
		})
	});
}
//#endregion
export { Card as n, Section as r, AppShell as t };
