// Warm-up ramp. The rung table is ported from openGym (AGPL-3.0,
// github.com/DuarteSantos8/openGym, frontend/src/lib/warmup-ramp.js).
//
//   compound, 60 kg and up     bar × 10, 40% × 5, 60% × 3, 80% × 1   (no bar: 40% × 8, 60% × 4, 80% × 1)
//   compound, 30 to 60 kg      bar × 10, 70% × 3                       (no bar: 50% × 8, 75% × 3)
//   compound, under 30 kg      bar × 10, or 50% × 8
//   isolation, 40 kg and up    50% × 10, 75% × 4
//   isolation, 10 to 40 kg     50% × 10
//   isolation, under 10 kg     nothing

type Rung = { wp?: number; wb?: boolean; r: number };

export function autoRungs({
  work,
  bar = 0,
  compound = false,
}: {
  work: number;
  bar?: number;
  compound?: boolean;
}): Rung[] {
  if (!(work > 0)) return [];
  const hasBar = bar > 0 && bar < work;
  if (compound) {
    if (work >= 60)
      return hasBar
        ? [
            { wb: true, r: 10 },
            { wp: 40, r: 5 },
            { wp: 60, r: 3 },
            { wp: 80, r: 1 },
          ]
        : [
            { wp: 40, r: 8 },
            { wp: 60, r: 4 },
            { wp: 80, r: 1 },
          ];
    if (work >= 30)
      return hasBar
        ? [
            { wb: true, r: 10 },
            { wp: 70, r: 3 },
          ]
        : [
            { wp: 50, r: 8 },
            { wp: 75, r: 3 },
          ];
    return hasBar ? [{ wb: true, r: 10 }] : [{ wp: 50, r: 8 }];
  }
  if (work >= 40)
    return [
      { wp: 50, r: 10 },
      { wp: 75, r: 4 },
    ];
  if (work >= 10) return [{ wp: 50, r: 10 }];
  return [];
}

export type WarmupSet = { load: number; reps: number; label: string };

/** Rungs as real sets, rounded to `step`. Duplicates and rungs at the work weight are dropped. */
export function warmupSets(
  work: number,
  opts: { bar?: number; compound?: boolean; step?: number } = {},
): WarmupSet[] {
  const step = opts.step ?? 2.5;
  const out: WarmupSet[] = [];
  for (const rung of autoRungs({ work, bar: opts.bar, compound: opts.compound })) {
    const raw = rung.wb ? (opts.bar ?? 0) : (work * (rung.wp ?? 0)) / 100;
    const load = Math.max(0, Math.round(raw / step) * step);
    if (load >= work) continue;
    if (out.length && out[out.length - 1].load === load) continue;
    out.push({ load, reps: rung.r, label: rung.wb ? "Barra" : `${rung.wp}%` });
  }
  return out;
}
