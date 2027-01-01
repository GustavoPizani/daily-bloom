import { useStore } from "@/lib/store";
import { CHAVE_COPIA_PERDIDA } from "@/lib/syncEngine";

// Aviso global: uma mudança deste aparelho não entrou na nuvem porque outro aparelho gravou antes.
// A cópia do que ia se perder fica guardada aqui neste aparelho até o usuário salvar o arquivo.
export function PerdaAvisoGlobal() {
  const perdaAt = useStore((s) => s.perdaAt);
  const fechar = useStore((s) => s.fecharAvisoPerda);
  if (!perdaAt) return null;

  const salvar = async () => {
    const guardado = localStorage.getItem(CHAVE_COPIA_PERDIDA);
    if (!guardado) return;
    const arquivo = new File([guardado], "reset-mudancas-nao-salvas.json", { type: "application/json" });
    try {
      if (navigator.canShare?.({ files: [arquivo] })) {
        await navigator.share({ files: [arquivo], title: "Mudanças não salvas do Reset" });
      } else {
        const url = URL.createObjectURL(arquivo);
        const a = document.createElement("a");
        a.href = url;
        a.download = arquivo.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      }
    } catch {
      // cancelou ou falhou: a cópia continua guardada neste aparelho
    }
  };

  return (
    <div className="fixed inset-x-0 top-0 z-[80] border-b border-destructive/60 bg-background px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] shadow-lg">
      <p className="text-sm">
        Uma mudança feita neste aparelho não entrou na nuvem, porque outro aparelho gravou antes. Ela foi guardada aqui. Os dados da nuvem estão no app.
      </p>
      <div className="mt-2 flex gap-2">
        <button onClick={salvar} className="min-h-11 flex-1 rounded-xl border border-border text-sm font-medium">
          Salvar cópia
        </button>
        <button onClick={fechar} className="min-h-11 flex-1 rounded-xl text-sm text-muted-foreground">
          Fechar aviso
        </button>
      </div>
    </div>
  );
}
