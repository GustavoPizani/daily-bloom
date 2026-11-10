import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { XP } from "@/lib/game/engine";
import type { Game } from "@/lib/game/useGame";
import { todayKey } from "@/lib/store";

export function XpChip({ xp, done = false }: { xp: number; done?: boolean }) {
  return (
    <span
      className={`font-display shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
        done ? "bg-xp/20 text-xp" : "bg-white/5 text-muted-foreground"
      }`}
    >
      +{xp} XP
    </span>
  );
}

type Quest = {
  id: string;
  icon: string;
  title: string;
  xp: number;
  done: boolean;
  to: "/" | "/morning" | "/food" | "/workout" | "/health";
  detail?: string;
};

/** The automatic daily quests — the ones that are not a to-do or a habit card. */
export function DailyQuests({ game }: { game: Game }) {
  const g = game.input;
  const date = todayKey();
  const morningActive = g.morningChecklist.filter((m) => !m.paused).length;
  const morningDone = Object.values(g.morning[date]?.checks ?? {}).filter(Boolean).length;
  const water = g.water[date] ?? 0;
  const meals = g.meals.filter((m) => m.date === date).length;
  const trained = g.workouts.some((w) => w.date === date);
  const weighed = g.weightLog[date] !== undefined;

  const quests: Quest[] = [
    {
      id: "morning",
      icon: "🌅",
      title: "Rotina da manhã completa",
      xp: morningActive * XP.morningItem + XP.morningAll,
      done: morningActive > 0 && morningDone >= morningActive,
      to: "/morning",
      detail: `${morningDone}/${morningActive}`,
    },
    {
      id: "water",
      icon: "💧",
      title: `Beber ${g.targets.waterLiters} L de água`,
      xp: XP.water,
      done: water >= g.targets.waterLiters,
      to: "/food",
      detail: `${water} L`,
    },
    {
      id: "meals",
      icon: "🍱",
      title: "Registrar as refeições",
      xp: XP.meal * XP.mealMaxPerDay,
      done: meals >= 3,
      to: "/food",
      detail: `${meals}`,
    },
    {
      id: "train",
      icon: "⚔️",
      title: "Treinar",
      xp: XP.workoutDay,
      done: trained,
      to: "/workout",
      detail: trained ? "feito" : `+${XP.set} XP/série`,
    },
    {
      id: "weight",
      icon: "⚖️",
      title: "Registrar o peso",
      xp: XP.weight,
      done: weighed,
      to: "/health",
    },
  ];

  return (
    <div className="space-y-2">
      {quests.map((q) => (
        <Link
          key={q.id}
          to={q.to}
          className={`card-game flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${q.done ? "opacity-70" : "hover:border-accent/40"}`}
        >
          <span className="text-lg">{q.icon}</span>
          <div className="min-w-0 flex-1">
            <p className={`text-sm ${q.done ? "text-muted-foreground line-through" : ""}`}>
              {q.title}
            </p>
            {q.detail && <p className="text-[10px] text-muted-foreground">{q.detail}</p>}
          </div>
          {q.done ? (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-xp/20">
              <Check className="h-3.5 w-3.5 text-xp" strokeWidth={3} />
            </span>
          ) : null}
          <XpChip xp={q.xp} done={q.done} />
        </Link>
      ))}
    </div>
  );
}

export function WeeklyChallenges({ game }: { game: Game }) {
  const now = new Date();
  const daysLeft = 6 - now.getUTCDay();
  return (
    <div className="space-y-2">
      <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        {daysLeft === 0
          ? "Último dia da semana"
          : `Termina em ${daysLeft} dia${daysLeft > 1 ? "s" : ""}`}
      </p>
      {game.thisWeek.map((c) => {
        const pct = c.target > 0 ? c.progress / c.target : 0;
        return (
          <div
            key={c.def.id}
            className={`card-game relative overflow-hidden rounded-xl p-3 ${c.done ? "glow-accent" : ""}`}
          >
            <div className="flex items-center gap-3">
              <span className="text-xl">{c.def.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{c.title}</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${c.done ? "bg-accent" : "bg-xp"}`}
                      style={{ width: `${pct * 100}%` }}
                    />
                  </div>
                  <span className="font-display text-xs font-bold">
                    {c.progress}/{c.target}
                  </span>
                </div>
              </div>
              <XpChip xp={c.def.xp} done={c.done} />
            </div>
            {c.done && (
              <span className="badge-skew absolute right-2 top-1 bg-accent px-1.5 text-[9px] font-bold uppercase text-accent-foreground">
                <span>Completo!</span>
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
