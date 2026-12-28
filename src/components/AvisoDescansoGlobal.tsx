// Dono único do aviso de fim de descanso. Roda em qualquer tela do app, não só no treino.
// Lê o descanso do treino salvo a cada segundo e avisa uma vez por descanso.
import { useEffect } from "react";
import { avisoLocalDescanso, estadoAvisos } from "@/lib/push";
import { aoFimDoDescanso } from "@/lib/pushLogica";
import { deveAvisarFimDescanso } from "@/lib/treinoSessao";
import { cancelarAvisoDescanso } from "@/lib/avisoDescanso";
import { supabase } from "@/lib/supabaseClient";
import { gravarMarcaDescanso, lerMarcaDescanso, lerTreinoBruto } from "@/lib/treinoEmAndamento";

export function AvisoDescansoGlobal() {
  useEffect(() => {
    const id = setInterval(() => {
      const bruto = lerTreinoBruto();
      const restEndsAt = typeof bruto?.restEndsAt === "number" ? bruto.restEndsAt : null;
      if (restEndsAt === null) return;
      const agora = Date.now();
      if (!deveAvisarFimDescanso({ restEndsAt, agora, marcadoPara: lerMarcaDescanso() })) return;

      // Marca antes de avisar: mesmo que a leitura seguinte aconteça no mesmo instante, não sai duas vezes.
      gravarMarcaDescanso(restEndsAt);
      try {
        navigator.vibrate?.([200, 100, 200]);
      } catch {
        // Sem vibração (iPhone, por exemplo): fica só o aviso.
      }
      const visivel = document.visibilityState === "visible";
      void aoFimDoDescanso(
        { visivel, atrasoMs: agora - restEndsAt },
        {
          mostrarLocal: avisoLocalDescanso,
          cancelarPush: () =>
            estadoAvisos() === "granted" ? cancelarAvisoDescanso(supabase) : Promise.resolve(false),
        },
      );
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return null;
}
