import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Repeat, Pencil, Check, Lock } from "lucide-react";
import { AppShell, Section } from "@/components/AppShell";
import { useStore } from "@/lib/store";
import { useGame } from "@/lib/game/useGame";
import { ACHIEVEMENTS, DAY_GOAL, addDays, todayKeyUTC, weekStartOf } from "@/lib/game/engine";
import { ATTRS, TIERS, rankOf } from "@/lib/game/levels";
import { HeroCard } from "@/components/game/HeroCard";
import { HeroAvatar, useHeroBody, useHeroName } from "@/components/game/HeroAvatar";

export const Route = createFileRoute("/hero")({
  head: () => ({ meta: [{ title: "Herói — Reset" }] }),
  component: HeroPage,
});

function HeroPage() {
  const game = useGame();
  const hero = useStore((s) => s.hero);
  const updateHero = useStore((s) => s.updateHero);
  const [editing, setEditing] = useState(false);
  const heroName = useHeroName();
  const [name, setName] = useState(heroName);
  const body = useHeroBody();

  const { stats } = game;

  return (
    <AppShell title="Herói">
      <div className="mb-6">
        <HeroCard game={game} />
      </div>

      {/* identity */}
      <Section title="Identidade">
        <div className="card-game flex items-center gap-3 rounded-xl p-3">
          {editing ? (
            <form
              className="flex flex-1 items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                updateHero({ name: name.trim() });
                setEditing(false);
              }}
            >
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={24}
                placeholder="Nome do herói"
                className="flex-1 border-b border-border bg-transparent py-1 text-sm outline-none focus:border-accent"
              />
              <button className="text-accent">
                <Check className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <button
              onClick={() => setEditing(true)}
              className="flex flex-1 items-center gap-2 text-left text-sm"
            >
              <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
              {heroName}
            </button>
          )}
          <button
            onClick={() => updateHero({ body: body === "male" ? "female" : "male" })}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[11px] uppercase tracking-wider text-muted-foreground hover:text-foreground"
          >
            <Repeat className="h-3.5 w-3.5" /> {body === "male" ? "Heroína" : "Herói"}
          </button>
        </div>
      </Section>

      {/* attributes */}
      <Section title="Atributos">
        <div className="grid grid-cols-2 gap-2">
          {ATTRS.map((a) => {
            const lv = game.attrs[a.id];
            return (
              <div key={a.id} className="card-game rounded-xl p-3">
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-sm font-bold" style={{ color: a.color }}>
                    {a.name}
                  </span>
                  <span className="font-display text-2xl font-bold">{lv.level}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${lv.pct * 100}%`,
                      background: a.color,
                      boxShadow: `0 0 8px ${a.color}`,
                    }}
                  />
                </div>
                <p className="mt-1.5 text-[10px] text-muted-foreground">{a.hint}</p>
                <p className="text-[10px] text-muted-foreground">
                  {Math.round(game.attrXp[a.id]).toLocaleString("pt-BR")} XP
                </p>
              </div>
            );
          })}
        </div>
      </Section>

      {/* heatmap */}
      <Section title="Últimas 12 semanas">
        <Heatmap days={game.days} />
      </Section>

      {/* stats */}
      <Section title="Registro de batalha">
        <div className="grid grid-cols-3 gap-2">
          <Stat label="XP total" value={game.totalXp.toLocaleString("pt-BR")} />
          <Stat label="Maior sequência" value={`${stats.bestStreak} d`} />
          <Stat label="Dias de treino" value={stats.workoutDays} />
          <Stat label="Séries" value={stats.totalSets} />
          <Stat
            label="Volume"
            value={`${(stats.volumeKg / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} t`}
          />
          <Stat label="Desafios" value={stats.challengesDone} />
        </div>
      </Section>

      {/* achievements */}
      <Section title={`Conquistas · ${game.unlocked.size}/${ACHIEVEMENTS.length}`}>
        <div className="grid grid-cols-3 gap-2">
          {ACHIEVEMENTS.map((a) => {
            const got = game.unlocked.has(a.id);
            return (
              <div
                key={a.id}
                className={`card-game flex flex-col items-center rounded-xl p-3 text-center ${got ? "glow-accent" : "opacity-45"}`}
                title={a.desc}
              >
                <span className={`text-3xl ${got ? "" : "grayscale"}`}>
                  {got ? a.icon : <Lock className="my-1 h-7 w-7 text-muted-foreground" />}
                </span>
                <p className="font-display mt-1 text-xs font-bold leading-tight">{a.name}</p>
                <p className="mt-0.5 text-[9px] leading-tight text-muted-foreground">{a.desc}</p>
              </div>
            );
          })}
        </div>
      </Section>

      {/* rank ladder */}
      <Section title="Escada de ranks">
        <div className="space-y-1.5">
          {TIERS.map((t, i) => {
            const startLv = i * 9 + 1;
            const current = game.rank.tierIndex === i;
            const reached = game.rank.tierIndex >= i;
            return (
              <div
                key={t.id}
                className={`card-game flex items-center gap-3 rounded-xl px-3 py-2 ${current ? "glow-accent" : ""} ${reached ? "" : "opacity-50"}`}
              >
                <div className="h-9 w-9 shrink-0">
                  <HeroAvatar tier={t} size={36} />
                </div>
                <div className="flex-1">
                  <p className="font-display font-bold" style={{ color: t.color }}>
                    {t.name}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{t.title}</p>
                </div>
                <span className="text-[11px] text-muted-foreground">Nv. {startLv}+</span>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-[10px] text-muted-foreground">
          Cada rank tem 3 divisões (III → II → I). Você está em {rankOf(game.progress.level).label}.
          Um dia conta para a sequência quando rende {DAY_GOAL} XP.
        </p>
      </Section>

      <p className="pb-4 text-center text-[9px] text-muted-foreground/60">
        Arte dos heróis criada para o Daily Bloom.
      </p>
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card-game rounded-xl p-3 text-center">
      <p className="font-display text-xl font-bold">{value}</p>
      <p className="text-[9px] uppercase tracking-wider text-muted-foreground">{label}</p>
    </div>
  );
}

function Heatmap({ days }: { days: Map<string, { total: number }> }) {
  const today = todayKeyUTC();
  const start = addDays(weekStartOf(today), -7 * 11);
  const weeks = Array.from({ length: 12 }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)),
  );
  const shade = (xp: number) =>
    xp <= 0 ? 0 : xp < DAY_GOAL * 0.5 ? 1 : xp < DAY_GOAL ? 2 : xp < DAY_GOAL * 2 ? 3 : 4;
  const colors = [
    "oklch(1 0 0 / 0.06)",
    "oklch(0.72 0.19 45 / 0.3)",
    "oklch(0.72 0.19 45 / 0.55)",
    "oklch(0.72 0.19 45 / 0.8)",
    "oklch(0.78 0.2 45)",
  ];
  return (
    <div className="card-game rounded-xl p-3">
      <div className="flex justify-between gap-1">
        {weeks.map((week, i) => (
          <div key={i} className="flex flex-1 flex-col gap-1">
            {week.map((d) => {
              const xp = days.get(d)?.total ?? 0;
              return (
                <div
                  key={d}
                  title={`${d}: ${xp} XP`}
                  className={`aspect-square w-full rounded-[3px] ${d === today ? "ring-1 ring-foreground" : ""}`}
                  style={{ background: d > today ? "transparent" : colors[shade(xp)] }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
