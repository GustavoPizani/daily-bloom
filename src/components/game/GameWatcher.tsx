import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useGame } from "@/lib/game/useGame";
import { ACHIEVEMENTS } from "@/lib/game/engine";
import { HeroArt } from "./HeroAvatar";
import { RankBadge } from "./HeroCard";

/**
 * Lives in the app shell: shows a floating "+N XP" whenever XP goes up, a full-screen
 * LEVEL UP when the level passes the last one the player saw, and a banner for each
 * newly unlocked achievement.
 */
export function GameWatcher() {
  const game = useGame();
  const hero = useStore((s) => s.hero);
  const updateHero = useStore((s) => s.updateHero);
  const prevXp = useRef<number | null>(null);
  const [floats, setFloats] = useState<{ id: number; xp: number }[]>([]);

  // +XP floats
  useEffect(() => {
    const prev = prevXp.current;
    prevXp.current = game.totalXp;
    if (prev === null || game.totalXp <= prev) return;
    const id = Date.now();
    setFloats((f) => [...f, { id, xp: game.totalXp - prev }]);
    const t = setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 1700);
    return () => clearTimeout(t);
  }, [game.totalXp]);

  // First run: remember what's already there so nothing pops for old progress.
  useEffect(() => {
    if (hero.lastSeenLevel === undefined || hero.seenAchievements === undefined) {
      updateHero({
        lastSeenLevel: hero.lastSeenLevel ?? game.progress.level,
        seenAchievements: hero.seenAchievements ?? [...game.unlocked],
      });
    }
  }, [hero.lastSeenLevel, hero.seenAchievements, game.progress.level, game.unlocked, updateHero]);

  const levelUp = hero.lastSeenLevel !== undefined && game.progress.level > hero.lastSeenLevel;
  const newAch =
    hero.seenAchievements !== undefined
      ? ACHIEVEMENTS.find((a) => game.unlocked.has(a.id) && !hero.seenAchievements!.includes(a.id))
      : undefined;

  return (
    <>
      <div className="pointer-events-none fixed left-1/2 top-20 z-[70]">
        {floats.map((f) => (
          <div
            key={f.id}
            className="animate-float-up font-display absolute left-0 whitespace-nowrap text-2xl font-bold text-xp drop-shadow-[0_0_10px_var(--xp)]"
          >
            +{f.xp} XP
          </div>
        ))}
      </div>

      {levelUp && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => updateHero({ lastSeenLevel: game.progress.level })}
        >
          <div className="rays animate-rays absolute h-[140vmin] w-[140vmin] opacity-60" />
          <div className="animate-burst relative flex flex-col items-center px-8 text-center">
            <p
              className="font-display text-6xl font-bold italic tracking-tight"
              style={{
                color: game.rank.tier.color,
                textShadow: `0 0 30px ${game.rank.tier.glow}, 4px 4px 0 #000`,
              }}
            >
              LEVEL UP!
            </p>
            <HeroArt tier={game.rank.tier} className="my-4 h-[46vh] w-auto" />
            <p className="font-display text-4xl font-bold">Nível {game.progress.level}</p>
            <div className="mt-3">
              <RankBadge game={game} className="text-sm" />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{game.rank.tier.title}</p>
            <button className="mt-8 rounded-xl bg-accent px-8 py-3 font-display text-lg font-bold uppercase text-accent-foreground glow-accent">
              Continuar
            </button>
          </div>
        </div>
      )}

      {!levelUp && newAch && (
        <div className="fixed inset-x-0 top-16 z-[75] flex justify-center px-4">
          <button
            onClick={() =>
              updateHero({ seenAchievements: [...(hero.seenAchievements ?? []), newAch.id] })
            }
            className="animate-burst card-game glow-accent flex w-full max-w-sm items-center gap-3 rounded-2xl p-4 text-left"
          >
            <span className="text-4xl">{newAch.icon}</span>
            <div className="flex-1">
              <p className="text-[10px] uppercase tracking-[0.2em] text-accent">
                Conquista desbloqueada
              </p>
              <p className="font-display text-xl font-bold">{newAch.name}</p>
              <p className="text-xs text-muted-foreground">{newAch.desc}</p>
            </div>
            {newAch.xp > 0 && (
              <span className="font-display text-lg font-bold text-xp">+{newAch.xp}</span>
            )}
          </button>
        </div>
      )}
    </>
  );
}
