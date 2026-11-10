// Level curve, rank tiers and attribute levels.
//
// XP is never stored: it is derived from the logged history every time (see xp.ts), so
// the level is always consistent with the data — fixing a log fixes the level too.

/** Total XP needed to reach `level` (level 1 = 0 XP). Grows a bit faster than linear. */
export function xpToReach(level: number): number {
  if (level <= 1) return 0;
  return Math.round(60 * Math.pow(level - 1, 1.6));
}

export function levelFromXp(xp: number): number {
  let lv = 1;
  while (xpToReach(lv + 1) <= xp) lv++;
  return lv;
}

export type LevelProgress = {
  level: number;
  xp: number;
  into: number; // xp earned inside the current level
  span: number; // xp the current level is wide
  pct: number; // 0..1
};

export function levelProgress(xp: number): LevelProgress {
  const level = levelFromXp(xp);
  const base = xpToReach(level);
  const next = xpToReach(level + 1);
  const span = next - base;
  return { level, xp, into: xp - base, span, pct: span > 0 ? (xp - base) / span : 0 };
}

// ── Rank tiers ──────────────────────────────────────────────────────────────────
// 8 tiers × 3 divisions (III → II → I), 9 levels per tier. Past the last tier you stay Legend.

export type Tier = {
  id: string;
  name: string;
  title: string; // the hero's stage name shown on the character card
  color: string; // main tint
  glow: string; // outer glow
};

export const TIERS: Tier[] = [
  { id: "bronze", name: "Bronze", title: "Novato", color: "#c46a2b", glow: "rgba(196,106,43,.55)" },
  {
    id: "silver",
    name: "Prata",
    title: "Aprendiz",
    color: "#b9c3cf",
    glow: "rgba(185,195,207,.5)",
  },
  { id: "gold", name: "Ouro", title: "Guerreiro", color: "#f2b632", glow: "rgba(242,182,50,.55)" },
  {
    id: "platinum",
    name: "Platina",
    title: "Veterano",
    color: "#3fd0c0",
    glow: "rgba(63,208,192,.5)",
  },
  {
    id: "emerald",
    name: "Esmeralda",
    title: "Elite",
    color: "#2fd67a",
    glow: "rgba(47,214,122,.5)",
  },
  {
    id: "diamond",
    name: "Diamante",
    title: "Campeão",
    color: "#4fb4ff",
    glow: "rgba(79,180,255,.55)",
  },
  {
    id: "master",
    name: "Mestre",
    title: "Mestre",
    color: "#b56bff",
    glow: "rgba(181,107,255,.55)",
  },
  { id: "legend", name: "Lenda", title: "Lenda", color: "#ff3b4e", glow: "rgba(255,59,78,.6)" },
];

const LEVELS_PER_TIER = 9;
const DIVISIONS = ["III", "II", "I"] as const;

export type Rank = {
  tier: Tier;
  tierIndex: number;
  division: (typeof DIVISIONS)[number];
  label: string;
};

export function rankOf(level: number): Rank {
  const idx = Math.min(TIERS.length - 1, Math.floor((level - 1) / LEVELS_PER_TIER));
  const within =
    idx === TIERS.length - 1 && level > TIERS.length * LEVELS_PER_TIER
      ? LEVELS_PER_TIER - 1
      : (level - 1) % LEVELS_PER_TIER;
  const division = DIVISIONS[Math.min(2, Math.floor(within / 3))];
  const tier = TIERS[idx];
  return { tier, tierIndex: idx, division, label: `${tier.name} ${division}` };
}

/** First level of the next tier, or null when already Legend. */
export function nextTierAt(level: number): number | null {
  const idx = Math.floor((level - 1) / LEVELS_PER_TIER);
  if (idx >= TIERS.length - 1) return null;
  return (idx + 1) * LEVELS_PER_TIER + 1;
}

// ── Attributes ─────────────────────────────────────────────────────────────────

export type AttrId = "str" | "vit" | "int" | "dis";

export const ATTRS: { id: AttrId; short: string; name: string; color: string; hint: string }[] = [
  { id: "str", short: "FOR", name: "Força", color: "#ff5a3c", hint: "Treinos e séries" },
  {
    id: "vit",
    short: "VIT",
    name: "Vitalidade",
    color: "#2fd67a",
    hint: "Água, comida, peso, remédios",
  },
  { id: "int", short: "MEN", name: "Mente", color: "#4fb4ff", hint: "Rotina da manhã e to-dos" },
  {
    id: "dis",
    short: "DIS",
    name: "Disciplina",
    color: "#f2b632",
    hint: "Hábitos, sono e planejamento",
  },
];

/** Attributes level on a gentler curve than the hero level. */
export function attrLevel(xp: number): LevelProgress {
  const p = levelProgress(xp * 3);
  const base = xpToReach(p.level) / 3;
  const span = (xpToReach(p.level + 1) - xpToReach(p.level)) / 3;
  return { level: p.level, xp, into: xp - base, span, pct: p.pct };
}
