import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { Home, Sunrise, UtensilsCrossed, Dumbbell, Settings as SettingsIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";

const tabs = [
  { to: "/", label: "Hoje", icon: Home },
  { to: "/morning", label: "Manhã", icon: Sunrise },
  { to: "/food", label: "Comida", icon: UtensilsCrossed },
  { to: "/workout", label: "Treino", icon: Dumbbell },
  { to: "/settings", label: "Ajustes", icon: SettingsIcon },
] as const;

export function AppShell({ title, children }: { title: string; children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const user = useStore((s) => s.user);
  const navigate = useNavigate();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => setHydrated(true), []);
  useEffect(() => {
    if (hydrated && !user) navigate({ to: "/auth" });
  }, [hydrated, user, navigate]);

  if (!hydrated || !user) {
    return <div className="min-h-screen bg-background" />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-xl items-center justify-between px-5">
          <h1 className="text-[15px] font-medium tracking-tight">{title}</h1>
          <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            6M Challenge
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-5 pt-5 pb-28">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border/60 bg-background/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-xl items-stretch justify-between px-2">
          {tabs.map((t) => {
            const active = pathname === t.to;
            const Icon = t.icon;
            return (
              <Link
                key={t.to}
                to={t.to}
                className={`flex flex-1 flex-col items-center gap-1 py-3 text-[10px] uppercase tracking-[0.12em] transition-colors ${
                  active ? "text-accent" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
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
        <h2 className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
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
    <div className={`rounded-xl border border-border/60 bg-card p-4 ${className}`}>{children}</div>
  );
}