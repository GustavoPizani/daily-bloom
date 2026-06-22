import { createFileRoute } from "@tanstack/react-router";
import { Plus, X, Droplet, Pizza, Sparkles, Loader2 } from "lucide-react";
import { useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { AppShell, Card, Section } from "@/components/AppShell";
import { useStore, todayKey } from "@/lib/store";
import { estimateMacros, analyzeDiet } from "@/lib/groq";

export const Route = createFileRoute("/food")({
  head: () => ({ meta: [{ title: "Alimentação — Nordic" }] }),
  component: FoodPage,
});

function FoodPage() {
  const date = todayKey();
  const meals = useStore(useShallow((s) => s.meals.filter((m) => m.date === date)));
  const water = useStore((s) => s.water[date] ?? 0);
  const fastFood = useStore((s) => s.fastFood);
  const rules = useStore(useShallow((s) => s.foodRules.filter((r) => !r.paused)));
  const targets = useStore((s) => s.targets);
  const addMeal = useStore((s) => s.addMeal);
  const removeMeal = useStore((s) => s.removeMeal);
  const addWater = useStore((s) => s.addWater);
  const logFF = useStore((s) => s.logFastFood);

  const [form, setForm] = useState({ name: "", calories: "", protein: "", carbs: "", fat: "" });
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);

  const totals = meals.reduce(
    (acc, m) => ({
      cal: acc.cal + m.calories,
      p: acc.p + m.protein,
      c: acc.c + m.carbs,
      f: acc.f + m.fat,
    }),
    { cal: 0, p: 0, c: 0, f: 0 },
  );

  const lastFF = fastFood[fastFood.length - 1];
  const daysSinceFF = lastFF
    ? Math.floor((Date.now() - new Date(lastFF).getTime()) / 86400000)
    : null;
  const ffAlert = daysSinceFF !== null && daysSinceFF < targets.fastFoodEveryNDays;

  const handleAiMacros = async () => {
    if (!form.name.trim()) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const result = await estimateMacros(form.name.trim());
      setForm((f) => ({
        ...f,
        calories: String(result.calories),
        protein: String(result.protein),
        carbs: String(result.carbs),
        fat: String(result.fat),
      }));
    } catch {
      setAiError("Não foi possível estimar. Preencha manualmente.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleAnalysis = async () => {
    if (meals.length === 0) return;
    setAnalysisLoading(true);
    setAnalysis(null);
    try {
      const text = await analyzeDiet(meals, totals);
      setAnalysis(text);
    } catch {
      setAnalysis("Não foi possível gerar a análise agora.");
    } finally {
      setAnalysisLoading(false);
    }
  };

  return (
    <AppShell title="Alimentação">
      <Section title="Resumo de hoje">
        <Card>
          <div className="grid grid-cols-4 gap-3 text-center">
            {[
              { label: "Kcal", value: totals.cal },
              { label: "Prot", value: `${totals.p}g` },
              { label: "Carb", value: `${totals.c}g` },
              { label: "Gord", value: `${totals.f}g` },
            ].map((s) => (
              <div key={s.label}>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.label}</p>
                <p className="mt-1 text-lg font-medium">{s.value}</p>
              </div>
            ))}
          </div>

          {meals.length > 0 && (
            <div className="mt-4 border-t border-border pt-4">
              {analysis ? (
                <div className="space-y-2">
                  <p className="text-xs leading-relaxed text-muted-foreground">{analysis}</p>
                  <button
                    onClick={() => setAnalysis(null)}
                    className="text-[10px] uppercase tracking-wider text-muted-foreground underline-offset-2 hover:underline"
                  >
                    Fechar
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleAnalysis}
                  disabled={analysisLoading}
                  className="flex w-full items-center justify-center gap-1.5 text-[11px] uppercase tracking-wider text-accent disabled:opacity-60"
                >
                  {analysisLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  {analysisLoading ? "Analisando…" : "Análise nutricional IA"}
                </button>
              )}
            </div>
          )}
        </Card>
      </Section>

      <Section title="Refeições">
        {meals.map((m) => (
          <Card key={m.id} className="flex items-center justify-between">
            <div>
              <p className="text-sm">{m.name}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {m.calories} kcal · P {m.protein}g · C {m.carbs}g · G {m.fat}g
              </p>
            </div>
            <button onClick={() => removeMeal(m.id)} className="text-muted-foreground hover:text-destructive">
              <X className="h-4 w-4" />
            </button>
          </Card>
        ))}
        <Card>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!form.name.trim()) return;
              addMeal({
                date,
                name: form.name.trim(),
                calories: Number(form.calories) || 0,
                protein: Number(form.protein) || 0,
                carbs: Number(form.carbs) || 0,
                fat: Number(form.fat) || 0,
              });
              setForm({ name: "", calories: "", protein: "", carbs: "", fat: "" });
              setAiError(null);
            }}
            className="space-y-3"
          >
            <div className="flex items-center gap-2">
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Nome da refeição"
                className="flex-1 border-b border-border bg-transparent py-1 text-sm outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={handleAiMacros}
                disabled={aiLoading || !form.name.trim()}
                title="Estimar macros com IA"
                className="flex shrink-0 items-center gap-1 rounded-md border border-accent px-2 py-1 text-[10px] uppercase tracking-wider text-accent disabled:opacity-40"
              >
                {aiLoading ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                IA
              </button>
            </div>

            {aiError && <p className="text-[11px] text-destructive">{aiError}</p>}

            <div className="grid grid-cols-4 gap-2">
              {(["calories", "protein", "carbs", "fat"] as const).map((k) => (
                <input
                  key={k}
                  type="number"
                  value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                  placeholder={k === "calories" ? "kcal" : k === "protein" ? "P" : k === "carbs" ? "C" : "G"}
                  className="border-b border-border bg-transparent py-1 text-center text-sm outline-none focus:border-accent"
                />
              ))}
            </div>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-border py-2 text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5" /> Adicionar
            </button>
          </form>
        </Card>
      </Section>

      <Section title="Regras da alimentação">
        {rules.map((r) => (
          <Card key={r.id}>
            <p className="text-sm">{r.title}</p>
          </Card>
        ))}
      </Section>

      <Section title="Água">
        <Card>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplet className="h-4 w-4 text-accent" strokeWidth={1.5} />
              <span className="text-2xl font-medium">{water.toFixed(1)}L</span>
              <span className="text-xs text-muted-foreground">/ {targets.waterLiters}L</span>
            </div>
            <button
              onClick={() => addWater(date, -0.25)}
              className="rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground"
            >
              −250ml
            </button>
          </div>
          <div className="mt-3 h-1 overflow-hidden rounded bg-muted">
            <div
              className="h-full bg-accent transition-all"
              style={{ width: `${Math.min(100, (water / targets.waterLiters) * 100)}%` }}
            />
          </div>
          <form
            className="mt-3 flex gap-2 border-t border-border/40 pt-3"
            onSubmit={(e) => {
              e.preventDefault();
              const input = (e.currentTarget.elements.namedItem("waterMl") as HTMLInputElement);
              const ml = parseInt(input.value);
              if (!isNaN(ml) && ml > 0) {
                addWater(date, ml / 1000);
                input.value = "";
              }
            }}
          >
            <input
              name="waterMl"
              type="number"
              inputMode="numeric"
              placeholder="ml"
              className="flex-1 rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none focus:border-accent placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              className="rounded-lg bg-accent px-4 py-2 text-xs font-medium text-accent-foreground"
            >
              Adicionar
            </button>
          </form>
          <div className="mt-2 flex gap-1.5">
            {[200, 300, 500, 750].map((ml) => (
              <button
                key={ml}
                onClick={() => addWater(date, ml / 1000)}
                className="flex-1 rounded-md border border-border/60 py-1.5 text-[11px] text-muted-foreground hover:border-accent/50 hover:text-foreground"
              >
                {ml}ml
              </button>
            ))}
          </div>
        </Card>
      </Section>

      <Section title="Fast food">
        <Card>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Pizza className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                <p className="text-sm">Limite: 1x a cada {targets.fastFoodEveryNDays} dias</p>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {daysSinceFF === null
                  ? "Sem registro ainda."
                  : `Última vez há ${daysSinceFF} dia(s).`}
              </p>
              {ffAlert && (
                <p className="mt-2 text-xs text-destructive">
                  Abaixo do intervalo recomendado.
                </p>
              )}
            </div>
            <button
              onClick={() => logFF(date)}
              className="shrink-0 rounded-md border border-border px-3 py-1.5 text-xs"
            >
              Registrar
            </button>
          </div>
        </Card>
      </Section>
    </AppShell>
  );
}
