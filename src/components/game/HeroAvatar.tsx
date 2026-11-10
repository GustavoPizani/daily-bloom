import type { Tier } from "@/lib/game/levels";
import { useStore } from "@/lib/store";

// Original hero art, one per rank tier and body type, generated for this app
// (public/heroes/{male|female}-{tierId}.webp).

export type HeroBody = "male" | "female";

export const heroArt = (tier: Tier, body: HeroBody) => `/heroes/${body}-${tier.id}.webp`;

/** Default character names (the two people who use this app). */
export const HERO_NAMES: Record<HeroBody, string> = { male: "Gustavo Pizani", female: "Thaina Pizani" };

/** The hero name to show: the one the user typed, else the default for the chosen body. */
export function useHeroName(): string {
  const name = useStore((s) => s.hero.name);
  const body = useHeroBody();
  return name.trim() || HERO_NAMES[body];
}

export function useHeroBody(): HeroBody {
  const chosen = useStore((s) => s.hero.body);
  const sex = useStore((s) => s.profile.sex);
  return chosen ?? (sex === "feminino" ? "female" : "male");
}

/** Head-and-shoulders crop of the hero art inside a diamond frame in the tier colour. */
export function HeroAvatar({
  tier,
  size = 96,
  className = "",
  body,
}: {
  tier: Tier;
  size?: number;
  className?: string;
  body?: HeroBody;
}) {
  const defaultBody = useHeroBody();
  const src = heroArt(tier, body ?? defaultBody);

  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }}>
      <div
        className="rays animate-rays absolute -inset-3 rounded-full opacity-70"
        style={{ filter: `drop-shadow(0 0 6px ${tier.glow})` }}
      />
      <div
        className="absolute inset-0 rounded-[28%] rotate-45"
        style={{
          background: `linear-gradient(135deg, ${tier.color}, transparent 70%)`,
          boxShadow: `0 0 18px ${tier.glow}`,
        }}
      />
      <div className="absolute inset-[3px] overflow-hidden rounded-[26%] rotate-45 bg-[#1b1830]">
        <img
          src={src}
          alt={`Herói ${tier.title}`}
          draggable={false}
          className="h-full w-full object-cover"
          style={{
            objectPosition: "50% 6%",
            transform: "rotate(-45deg) scale(2.1) translateY(18%)",
          }}
        />
      </div>
    </div>
  );
}

/** Full-body hero art that fades into the card background on its left edge. */
export function HeroArt({
  tier,
  className = "",
  body,
}: {
  tier: Tier;
  className?: string;
  body?: HeroBody;
}) {
  const defaultBody = useHeroBody();
  return (
    <img
      src={heroArt(tier, body ?? defaultBody)}
      alt={`Herói ${tier.title}`}
      draggable={false}
      className={`pointer-events-none select-none object-cover object-top ${className}`}
      style={{
        maskImage:
          "linear-gradient(to right, transparent 0%, black 35%), linear-gradient(to top, transparent 0%, black 25%)",
        maskComposite: "intersect",
        WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 35%)",
        filter: `drop-shadow(0 0 18px ${tier.glow})`,
      }}
    />
  );
}
