import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Watch, Loader2, HeartPulse, RefreshCw } from "lucide-react";
import { useStore } from "@/lib/store";
import { KCAL_SOURCE_LABEL, bestKcal, fetchHealthImport, shortcutUrl } from "@/lib/health";
import { latestBodyWeight } from "@/lib/gym/energy";

/**
 * "Fetch from Apple Health" for one finished workout. Opens the iOS Shortcut with the workout's
 * exact window, then — when the user comes back to the app — polls for the import the Shortcut
 * posted and replaces the estimated kcal with the watch's numbers.
 */
export function WatchSync({ sessionId, compact = false }: { sessionId: string; compact?: boolean }) {
  const session = useStore((s) => (s.trainingSessions ?? []).find((t) => t.id === sessionId));
  const update = useStore((s) => s.updateTrainingSession);
  const profile = useStore((s) => s.profile);
  const weightLog = useStore((s) => s.weightLog);
  const bio = useStore((s) => s.bioimpedanceHistory);
  const [state, setState] = useState<"idle" | "waiting" | "checking" | "none" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const waiting = useRef(false);

  const check = useCallback(async () => {
    if (!session) return false;
    setState("checking");
    try {
      const stats = await fetchHealthImport(session.id);
      if (!stats) {
        setState(waiting.current ? "waiting" : "none");
        return false;
      }
      const kg = latestBodyWeight(weightLog, bio, profile) ?? 75;
      const fallback = session.estimateKcal ?? session.kcal;
      const best = bestKcal(stats, session.minutes, kg, profile, fallback);
      update(session.id, {
        kcal: best.kcal,
        kcalSource: best.source,
        estimateKcal: fallback,
        hr: stats.hrAvg ? { avg: Math.round(stats.hrAvg), max: stats.hrMax, min: stats.hrMin } : session.hr,
      });
      waiting.current = false;
      setState(best.source === "estimativa" ? "none" : "idle");
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setState("error");
      return false;
    }
  }, [session, weightLog, bio, profile, update]);

  // When the user returns from the Shortcuts app, poll a few times for the import.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let tries = 0;
    const poll = async () => {
      if (!waiting.current) return;
      const found = await check();
      if (!found && ++tries < 10) timer = setTimeout(poll, 3000);
      else if (!found) {
        waiting.current = false;
        setState("none");
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible" && waiting.current) {
        tries = 0;
        poll();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      if (timer) clearTimeout(timer);
    };
  }, [check]);

  if (!session?.startedAt || !session.endedAt) return null;

  const open = () => {
    waiting.current = true;
    setState("waiting");
    window.location.href = shortcutUrl({ id: session.id, startedAt: session.startedAt!, endedAt: session.endedAt! });
  };

  const synced = session.kcalSource === "relogio" || session.kcalSource === "fc";

  if (compact) {
    return (
      <button
        onClick={synced ? check : open}
        className="flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground"
        title={synced ? "Atualizar com o Apple Saúde" : "Buscar no Apple Saúde"}
      >
        {state === "checking" || state === "waiting" ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : synced ? (
          <RefreshCw className="h-3 w-3" />
        ) : (
          <Watch className="h-3 w-3" />
        )}
        {synced ? "" : "Relógio"}
      </button>
    );
  }

  return (
    <div className="mt-3 rounded-xl border border-border/60 bg-background/40 p-3">
      {synced && session.hr ? (
        <div className="flex items-center gap-3">
          <HeartPulse className="h-5 w-5 text-destructive" />
          <div className="flex-1 text-sm">
            FC média <b>{session.hr.avg}</b> bpm
            {session.hr.max ? (
              <>
                {" "}· máx <b>{Math.round(session.hr.max)}</b>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
      {synced ? (
        <p className="mt-1 text-[11px] text-muted-foreground">
          Gasto {KCAL_SOURCE_LABEL[session.kcalSource!]}
          {session.estimateKcal ? ` (estimativa era ${session.estimateKcal} kcal)` : ""}.
        </p>
      ) : (
        <>
          <button
            onClick={open}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-white/5 py-2.5 text-sm font-medium hover:bg-white/10"
          >
            {state === "waiting" || state === "checking" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Watch className="h-4 w-4" />
            )}
            {state === "waiting" || state === "checking" ? "Aguardando o Apple Saúde…" : "Buscar no Apple Saúde (relógio)"}
          </button>
          {state === "none" && (
            <p className="mt-2 text-[11px] text-muted-foreground">
              Nenhum dado do relógio nesse horário ainda. Abra o app do QCY para ele sincronizar com o Saúde e tente de novo
              (também dá pelo histórico de treinos).{" "}
              <button onClick={check} className="text-accent underline-offset-2 hover:underline">
                Verificar de novo
              </button>
            </p>
          )}
          {state === "error" && (
            <p className="mt-2 text-[11px] text-destructive">
              {error?.includes("health_imports") || error?.includes("relation")
                ? "A integração ainda não foi ativada no banco."
                : error}{" "}
              <Link to="/settings" className="underline">
                Configurar
              </Link>
            </p>
          )}
        </>
      )}
    </div>
  );
}
