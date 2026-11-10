import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
});

function AuthPage() {
  const login = useStore((s) => s.login);
  const signup = useStore((s) => s.signup);
  const user = useStore((s) => s.user);
  const sessionLoaded = useStore((s) => s.sessionLoaded);
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (sessionLoaded && user) navigate({ to: "/" });
  }, [sessionLoaded, user, navigate]);

  const onSubmit = async (e: React.FormEvent) => {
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
        if (needsConfirmation) {
          setNotice("Conta criada. Verifique seu e-mail para confirmar o acesso.");
        } else {
          navigate({ to: "/" });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível entrar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16">
        <div className="mb-12">
          <div className="mb-6 inline-flex h-10 w-10 items-center justify-center rounded-md border border-border/70">
            <span className="text-accent text-lg">△</span>
          </div>
          <p className="font-display text-3xl font-bold uppercase italic tracking-[0.12em] text-accent drop-shadow-[0_0_12px_var(--accent)]">Reset</p>
          <h1 className="mt-2 text-2xl font-medium tracking-tight">Desafio de 6 meses</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {mode === "login" ? "Entre para continuar a sua rotina." : "Crie sua conta para começar."}
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-5">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              E-mail
            </label>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full border-b border-border bg-transparent py-2 text-base outline-none transition-colors focus:border-accent"
              placeholder="voce@exemplo.com"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              Senha
            </label>
            <input
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-2 w-full border-b border-border bg-transparent py-2 text-base outline-none transition-colors focus:border-accent"
              placeholder="••••••••"
            />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          {notice && <p className="text-xs text-muted-foreground">{notice}</p>}
          <button
            type="submit"
            disabled={loading}
            className="mt-6 w-full rounded-md bg-accent py-3 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {loading ? "Aguarde…" : mode === "login" ? "Entrar" : "Criar conta"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setMode((m) => (m === "login" ? "signup" : "login"));
            setError(null);
            setNotice(null);
          }}
          className="mt-10 w-full text-center text-[11px] text-muted-foreground underline-offset-2 hover:underline"
        >
          {mode === "login" ? "Não tem conta? Criar conta" : "Já tem conta? Entrar"}
        </button>
      </div>
    </div>
  );
}