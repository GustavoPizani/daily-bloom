import { useEffect, useState } from "react";
import { INERT, MUSCLES, MUSCLE_NAME_PT, type MuscleSlug } from "@/lib/gym/muscles";

// Body outlines from MuscleMap by Melih Colpan (MIT, github.com/melihcolpan/MuscleMap),
// as converted to JSON by openGym. Served from /body-paths.json and fetched on first use.

type View = { vb: string; p: Record<string, string[]> };
type Paths = Record<"male" | "female", { front: View; back: View }>;

let CACHE: Paths | null = null;
let PENDING: Promise<Paths> | null = null;

function useBodyPaths() {
  const [paths, setPaths] = useState<Paths | null>(CACHE);
  useEffect(() => {
    if (CACHE) return;
    let alive = true;
    PENDING =
      PENDING ??
      fetch("/body-paths.json")
        .then((r) => r.json())
        .then((p: Paths) => (CACHE = p));
    PENDING.then((p) => alive && setPaths(p)).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return paths;
}

function Side({ view, levels }: { view: View; levels: Partial<Record<MuscleSlug, number>> }) {
  return (
    <svg viewBox={view.vb} className="h-full w-full">
      {INERT.map((slug) =>
        (view.p[slug] ?? []).map((d, i) => <path key={slug + i} className="bm-sil" d={d} />),
      )}
      {MUSCLES.map((slug) =>
        (view.p[slug] ?? []).map((d, i) => (
          <path key={slug + i} className={`bm-m l${levels[slug] ?? 0}`} d={d}>
            <title>{MUSCLE_NAME_PT[slug]}</title>
          </path>
        )),
      )}
    </svg>
  );
}

export function BodyMap({
  levels,
  body = "male",
  height = 220,
}: {
  levels: Partial<Record<MuscleSlug, number>>;
  body?: "male" | "female";
  height?: number;
}) {
  const paths = useBodyPaths();
  const g = paths?.[body] ?? paths?.male;
  return (
    <div className="flex items-center justify-center gap-2" style={{ height }}>
      {g ? (
        <>
          <Side view={g.front} levels={levels} />
          <Side view={g.back} levels={levels} />
        </>
      ) : null}
    </div>
  );
}

export function BodyMapLegend() {
  return (
    <div className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
      Menos
      {[0, 1, 2, 3, 4].map((l) => (
        <svg key={l} width="12" height="12">
          <rect width="12" height="12" rx="2" className={`bm-m l${l}`} />
        </svg>
      ))}
      Mais
    </div>
  );
}
