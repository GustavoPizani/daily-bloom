// Plate math. The stacking algorithm is ported from openGym (AGPL-3.0,
// github.com/DuarteSantos8/openGym, frontend/src/lib/plates.js).

export const PLATE_SIZES_KG = [25, 20, 15, 10, 5, 2.5, 1.25];
export const DEFAULT_BAR_KG = 20;

export type PlateInv = { w: number; n: number }[]; // pairs owned per size

export const DEFAULT_INVENTORY: PlateInv = PLATE_SIZES_KG.map((w) => ({ w, n: 6 }));

const Q = 100; // work in hundredths of a kg so 1.25 stays an integer
const q = (w: number) => Math.round(w * Q);

/**
 * Plates for one side (`weight` = load per side), heaviest first. Greedy when it lands exactly;
 * otherwise the fewest plates that hit the weight exactly; when nothing hits, the closest load
 * below and how much is missing.
 */
export function plateStack(
  weight: number,
  inv: PlateInv = DEFAULT_INVENTORY,
): { plates: number[]; missing: number } {
  const requested = Math.max(0, Number(weight) || 0);
  const target = Math.floor(requested * Q);
  if (target === 0) return { plates: [], missing: requested };
  const items = inv.filter((p) => p.w > 0 && p.n > 0).sort((a, b) => b.w - a.w);

  const greedy: number[] = [];
  let left = target;
  for (const p of items) {
    const unit = q(p.w);
    let k = Math.min(p.n, Math.floor(left / unit));
    while (k-- > 0) {
      greedy.push(p.w);
      left -= unit;
    }
  }
  const all = items.reduce((sum, p) => sum + q(p.w) * p.n, 0);
  if (left === 0 || target >= all)
    return { plates: greedy, missing: requested - (target - left) / Q };

  const n = items.length;
  const INF = 1e9;
  const f = Array.from({ length: n + 1 }, () => new Int32Array(target + 1).fill(INF));
  f[n][0] = 0;
  for (let i = n - 1; i >= 0; i--) {
    const unit = q(items[i].w);
    const cap = items[i].n;
    for (let s = 0; s <= target; s++) {
      let best = f[i + 1][s];
      for (let k = 1; k <= cap && k * unit <= s; k++) {
        const v = f[i + 1][s - k * unit];
        if (v + k < best) best = v + k;
      }
      f[i][s] = best;
    }
  }
  let sum = target;
  while (sum > 0 && f[0][sum] >= INF) sum--;
  const plates: number[] = [];
  let s = sum;
  for (let i = 0; i < n; i++) {
    const unit = q(items[i].w);
    const cap = items[i].n;
    for (let k = Math.min(cap, Math.floor(s / unit)); k >= 0; k--) {
      if (f[i + 1][s - k * unit] + k === f[i][s]) {
        for (let j = 0; j < k; j++) plates.push(items[i].w);
        s -= k * unit;
        break;
      }
    }
  }
  return { plates, missing: requested - sum / Q };
}

/** Plates per side for a barbell total. */
export function barbellPlates(total: number, bar = DEFAULT_BAR_KG, inv?: PlateInv) {
  if (total <= bar) return { perSide: 0, plates: [] as number[], missing: 0 };
  const perSide = (total - bar) / 2;
  const r = plateStack(perSide, inv);
  return { perSide, plates: r.plates, missing: Math.round(r.missing * 100) / 100 };
}

/** Is this exercise loaded on a barbell? (free-exercise-db equipment field) */
export const isBarbell = (equipment?: string) =>
  !!equipment && /barbell|e-z curl bar/i.test(equipment);
