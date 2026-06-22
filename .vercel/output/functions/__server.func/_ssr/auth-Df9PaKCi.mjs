import { i as __toESM } from "../_runtime.mjs";
import { n as require_jsx_runtime, r as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { s as useStore } from "./store-DF1ZDt8K.mjs";
import { _ as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/auth-Df9PaKCi.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function AuthPage() {
	const login = useStore((s) => s.login);
	const signup = useStore((s) => s.signup);
	const user = useStore((s) => s.user);
	const sessionLoaded = useStore((s) => s.sessionLoaded);
	const navigate = useNavigate();
	const [mode, setMode] = (0, import_react.useState)("login");
	const [email, setEmail] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [notice, setNotice] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (sessionLoaded && user) navigate({ to: "/" });
	}, [
		sessionLoaded,
		user,
		navigate
	]);
	const onSubmit = async (e) => {
		e.preventDefault();
		setError(null);
		setNotice(null);
		if (!email || !password) {
			setError("Informe e-mail e senha.");
			return;
		}
		setLoading(true);
		try {
			if (mode === "login") {
				await login(email, password);
				navigate({ to: "/" });
			} else {
				const { needsConfirmation } = await signup(email, password);
				if (needsConfirmation) setNotice("Conta criada. Verifique seu e-mail para confirmar o acesso.");
				else navigate({ to: "/" });
			}
		} catch (err) {
			setError(err instanceof Error ? err.message : "Não foi possível entrar.");
		} finally {
			setLoading(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen bg-background text-foreground flex flex-col",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-12",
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
							children: "Desafio de 6 meses"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm text-muted-foreground",
							children: mode === "login" ? "Entre para continuar a sua rotina." : "Crie sua conta para começar."
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit,
					className: "space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-[11px] uppercase tracking-[0.18em] text-muted-foreground",
							children: "E-mail"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "email",
							autoComplete: "email",
							value: email,
							onChange: (e) => setEmail(e.target.value),
							className: "mt-2 w-full border-b border-border bg-transparent py-2 text-base outline-none transition-colors focus:border-accent",
							placeholder: "voce@exemplo.com"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-[11px] uppercase tracking-[0.18em] text-muted-foreground",
							children: "Senha"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "password",
							autoComplete: mode === "login" ? "current-password" : "new-password",
							value: password,
							onChange: (e) => setPassword(e.target.value),
							className: "mt-2 w-full border-b border-border bg-transparent py-2 text-base outline-none transition-colors focus:border-accent",
							placeholder: "••••••••"
						})] }),
						error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-destructive",
							children: error
						}),
						notice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground",
							children: notice
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: loading,
							className: "mt-6 w-full rounded-md bg-accent py-3 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-60",
							children: loading ? "Aguarde…" : mode === "login" ? "Entrar" : "Criar conta"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => {
						setMode((m) => m === "login" ? "signup" : "login");
						setError(null);
						setNotice(null);
					},
					className: "mt-10 w-full text-center text-[11px] text-muted-foreground underline-offset-2 hover:underline",
					children: mode === "login" ? "Não tem conta? Criar conta" : "Já tem conta? Entrar"
				})
			]
		})
	});
}
//#endregion
export { AuthPage as component };
