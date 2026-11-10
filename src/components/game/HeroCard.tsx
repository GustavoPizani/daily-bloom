import { Link } from "@tanstack/react-router";
import { Flame, ChevronRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { ATTRS, nextTierAt } from "@/lib/game/levels";
import { DAY_GOAL } from "@/lib/game/engine";
import type { Game } from "@/lib/game/useGame";
import { HeroArt, useHeroName } from "./HeroAvatar";

export function XpBar({ pct, className = "h-2" }: { pct: number; className?: string }) {
  return (
    <div className={`w-full overflow-hidden rounded-full bg-white/10 ${className}`}>
      <div
        className="xp-bar h-full rounded-full transition-[width] duration-700"
        style={{ width: `${Math.max(2, pct * 100)}%` }}
      />
    </div>
  );
}

export function RankBadge({ game, className = "" }: { game: Game; className?: string }) {
  const { tier } = game.rank;
  return (
    <span
      className={`badge-skew inline-flex items-center px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${className}`}
      style={{ background: tier.color, color: "#10111a", boxShadow: `0 0 10px ${tier.glow}` }}
    >
      <span className="font-display">{game.rank.label}</span>
    </span>
  );
}

export function HeroCard({ game, compact = false }: { game: Game; compact?: boolean }) {
  const hero = useStore((s) => s.hero);
  const heroName = useHeroName();
  const { progress, rank, streak } = game;
  const tierAt = nextTierAt(progress.level);
  const todayPct = Math.min(1, streak.todayXp / DAY_GOAL);

  return (
    <div className="card-game relative overflow-hidden rounded-2xl">
      <div className="speed-lines absolute inset-0 opacity-80" />
      <div
        className="absolute -right-16 -top-16 h-48 w-48 rounded-full blur-3xl opacity-40"
        style={{ background: rank.tier.color }}
      />
      <HeroArt
        tier={rank.tier}
        className={`absolute right-0 top-0 w-[46%] ${compact ? "h-[150px]" : "h-[230px]"}`}
      />
      <div
        className={`relative flex items-end gap-4 p-4 ${compact ? "min-h-[150px]" : "min-h-[230px]"}`}
      >
        <div className="min-w-0 w-[60%]">
          <div className="flex flex-wrap items-center gap-2">
            <RankBadge game={game} />
            <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              {rank.tier.title}
            </span>
          </div>
          <p className="font-display mt-1 truncate text-xl font-bold leading-tight">
            {heroName}
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className="font-display text-3xl font-bold leading-none"
              style={{ color: rank.tier.color }}
            >
              Nv. {progress.level}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {progress.into.toLocaleString("pt-BR")} / {progress.span.toLocaleString("pt-BR")} XP
            </span>
          </div>
          <XpBar pct={progress.pct} className="mt-2 h-2" />
        </div>
      </div>

      <div className="relative grid grid-cols-3 gap-2 border-t border-white/5 px-4 py-3">
        <div className="flex items-center gap-2">
          <Flame
            className={`h-5 w-5 ${streak.current > 0 ? "text-accent drop-shadow-[0_0_6px_var(--accent)]" : "text-muted-foreground"}`}
          />
          <div>
            <p className="font-display text-lg font-bold leading-none">{streak.current}</p>
            <p className="text-[9px] uppercase tracking-wider text-muted-foreground">sequência</p>
          </div>
        </div>
        <div>
          <p className="font-display text-lg font-bold leading-none">
            {streak.todayXp}
            <span className="text-xs text-muted-foreground">/{DAY_GOAL}</span>
          </p>
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-accent transition-all"
              style={{ width: `${todayPct * 100}%` }}
            />
          </div>
          <p className="mt-0.5 text-[9px] uppercase tracking-wider text-muted-foreground">
            XP hoje
          </p>
        </div>
        <Link
          to="/hero"
          className="flex items-center justify-end gap-1 text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground"
        >
          {tierAt ? `Próx. rank Nv. ${tierAt}` : "Rank máximo"}
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {!compact && (
        <div className="relative grid grid-cols-4 gap-2 border-t border-white/5 px-4 py-3">
          {ATTRS.map((a) => {
            const lv = game.attrs[a.id];
            return (
              <div key={a.id}>
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-[11px] font-bold" style={{ color: a.color }}>
                    {a.short}
                  </span>
                  <span className="font-display text-sm font-bold">{lv.level}</span>
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${lv.pct * 100}%`, background: a.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
