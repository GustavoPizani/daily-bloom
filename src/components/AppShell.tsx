import { Onboarding } from "@/components/Onboarding";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { Home, Sunrise, Apple, Dumbbell, Heart, Settings, Swords } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabaseClient";
import { useGame } from "@/lib/game/useGame";
import { GameWatcher } from "@/components/game/GameWatcher";

const tabs = [
  { to: "/", label: "Hoje", icon: Home },
  { to: "/morning", label: "Manhã", icon: Sunrise },
  { to: "/food", label: "Comida", icon: Apple },
  { to: "/workout", label: "Treino", icon: Dumbbell },
  { to: "/health", label: "Saúde", icon: Heart },
  { to: "/hero", label: "Herói", icon: Swords },
] as const;

function HeaderLevel() {
  const game = useGame();
  return (
    <Link to="/hero" className="flex items-center gap-2">
      <span
        className="font-display flex h-7 min-w-7 items-center justify-center rounded-md px-1 text-sm font-bold"
        style={{ background: game.rank.tier.color, color: "#10111a", boxShadow: `0 0 10px ${game.rank.tier.glow}` }}
      >
        {game.progress.level}
      </span>
      <div className="w-20">
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="xp-bar h-full rounded-full" style={{ width: `${Math.max(3, game.progress.pct * 100)}%` }} />
        </div>
        <p className="mt-0.5 text-[9px] uppercase tracking-wider text-muted-foreground">🔥 {game.streak.current} dias</p>
      </div>
    </Link>
  );
}

export function AppShell({ title, children }: { title: string; children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const user = useStore((s) => s.user);
  const sessionLoaded = useStore((s) => s.sessionLoaded);
  const onboarded = useStore((s) => s.onboarded);
  const navigate = useNavigate();

  useEffect(() => {
    if (sessionLoaded && !user) navigate({ to: "/auth" });
  }, [sessionLoaded, user, navigate]);

  if (!sessionLoaded || !user) {
    return <div className="min-h-screen bg-background" />;
  }

  if (user.forcePasswordChange) {
    return <ForcePasswordChange />;
  }

  if (onboarded === false) {
    return <Onboarding />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-xl items-center justify-between px-5">
          <h1 className="font-display text-lg font-bold uppercase tracking-wide">{title}</h1>
          <div className="flex items-center gap-4">
            <HeaderLevel />
            <Link
              to="/settings"
              className={`text-muted-foreground transition-colors hover:text-foreground ${pathname === "/settings" ? "text-accent" : ""}`}
            >
              <Settings className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-5 pb-28">{children}</main>
      <GameWatcher />

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border/60 bg-background/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-xl items-stretch justify-between px-2">
          {tabs.map((t) => {
            const active = pathname === t.to;
            const Icon = t.icon;
            return (
              <Link
                key={t.to}
                to={t.to}
                className={`relative flex flex-1 flex-col items-center gap-1 py-3 text-[9px] uppercase tracking-[0.1em] transition-colors ${
                  active ? "text-accent" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {active && <span className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-accent shadow-[0_0_8px_var(--accent)]" />}
                <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2 : 1.5} />
                <span>{t.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-8">
      <div className="mb-3 flex items-end justify-between">
        <h2 className="font-display flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
          <span className="inline-block h-3 w-1 skew-x-[-12deg] bg-accent" />
          {title}
        </h2>
        {action}
      </div>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`card-game rounded-xl p-4 ${className}`}>{children}</div>
  );
}

function ForcePasswordChange() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError("A senha deve ter no mínimo 6 caracteres.");
      return;
    }
    setError(null);
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({
      password,
      data: { force_password_change: false },
    });
    setBusy(false);
    if (err) {
      setError(err.message);
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16">
        <div className="mb-10">
          <div className="mb-6 inline-flex h-10 w-10 items-center justify-center rounded-md border border-border/70">
            <span className="text-accent text-lg">△</span>
          </div>
          <p className="font-display text-3xl font-bold uppercase italic tracking-[0.12em] text-accent drop-shadow-[0_0_12px_var(--accent)]">Reset</p>
          <h1 className="mt-2 text-2xl font-medium tracking-tight">Definir senha</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Como este é o seu primeiro acesso, defina uma nova senha para continuar.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              Nova Senha
            </label>
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-2 w-full border-b border-border bg-transparent py-2 text-base outline-none transition-colors focus:border-accent"
              placeholder="••••••••"
            />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="mt-6 w-full rounded-md bg-accent py-3 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {busy ? "Salvando…" : "Salvar nova senha e entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}