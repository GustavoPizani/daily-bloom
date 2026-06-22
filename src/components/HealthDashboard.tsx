import { useMemo, useState } from "react";
import { useStore } from "../lib/store";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { Card, Section } from "@/components/AppShell";
import { TrendingDown, TrendingUp, Minus } from "lucide-react";

type MetricKey = "weight" | "muscleKg" | "fatPct";

const METRICS: { key: MetricKey; label: string; unit: string; color: string; decimals: number }[] = [
  { key: "weight", label: "Peso", unit: "kg", color: "#6366f1", decimals: 1 },
  { key: "muscleKg", label: "Músculo", unit: "kg", color: "#10b981", decimals: 1 },
  { key: "fatPct", label: "Gordura", unit: "%", color: "#f43f5e", decimals: 1 },
];

export function HealthDashboard() {
  const bioHistory = useStore((s) => s.bioimpedanceHistory);
  const meals = useStore((s) => s.meals);
  const workouts = useStore((s) => s.workouts);
  const [activeMetric, setActiveMetric] = useState<MetricKey>("weight");

  const bioData = useMemo(() => {
    return [...bioHistory].sort((a, b) => a.date.localeCompare(b.date));
  }, [bioHistory]);

  const latest = bioData[bioData.length - 1];
  const previous = bioData.length >= 2 ? bioData[bioData.length - 2] : null;

  const activeConfig = METRICS.find((m) => m.key === activeMetric)!;

  const chartData = useMemo(() => {
    return bioData.map((entry) => ({
      date: entry.date,
      value: entry[activeMetric] as number,
    }));
  }, [bioData, activeMetric]);

  const domain = useMemo(() => {
    if (chartData.length === 0) return [0, 100] as [number, number];
    const values = chartData.map((d) => d.value).filter((v) => v != null);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const pad = Math.max((max - min) * 0.15, 1);
    return [Math.floor(min - pad), Math.ceil(max + pad)] as [number, number];
  }, [chartData]);

  const fatLossPrediction = useMemo(() => {
    if (bioData.length === 0) return null;
    const latestBio = bioData[bioData.length - 1];
    if (!latestBio.bmr) return null;

    const today = new Date();
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      return d.toISOString().slice(0, 10);
    });

    const recentMeals = meals.filter((m) => last7Days.includes(m.date));
    if (recentMeals.length === 0) return null;
    const daysWithMeals = new Set(recentMeals.map((m) => m.date)).size;
    const totalCalories = recentMeals.reduce((acc, m) => acc + m.calories, 0);
    const avgCalories = totalCalories / daysWithMeals;

    const recentWorkouts = workouts.filter((w) => last7Days.includes(w.date));
    const workoutDays = new Set(recentWorkouts.map((w) => w.date)).size;

    let activityFactor = 1.2;
    if (workoutDays >= 5) activityFactor = 1.55;
    else if (workoutDays >= 3) activityFactor = 1.375;

    const estimatedTDEE = latestBio.bmr * activityFactor;
    const deficit = estimatedTDEE - avgCalories;

    if (deficit <= 0) return null;

    const weeklyFatLossKg = (deficit * 7) / 7700;
    return { deficit: Math.round(deficit), weeklyKg: weeklyFatLossKg, workoutDays, avgCalories: Math.round(avgCalories) };
  }, [bioData, meals, workouts]);

  if (bioData.length === 0) {
    return (
      <Section title="Evolucao corporal">
        <Card>
          <p className="py-4 text-center text-sm text-muted-foreground">
            Adicione dados de bioimpedancia na aba Saude para acompanhar sua evolucao.
          </p>
        </Card>
      </Section>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Stat cards */}
      <Section title="Composicao corporal">
        <div className="grid grid-cols-3 gap-2">
          {METRICS.map((m) => {
            const val = latest?.[m.key] as number | undefined;
            const prev = previous?.[m.key] as number | undefined;
            const delta = val != null && prev != null ? val - prev : null;
            const isGood = m.key === "weight" || m.key === "fatPct" ? (delta ?? 0) < 0 : (delta ?? 0) > 0;

            return (
              <button
                key={m.key}
                onClick={() => setActiveMetric(m.key)}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  activeMetric === m.key
                    ? "border-accent/50 bg-accent/5"
                    : "border-border/60"
                }`}
              >
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{m.label}</p>
                <p className="mt-1 text-lg font-semibold" style={{ color: m.color }}>
                  {val != null ? val.toFixed(m.decimals) : "—"}
                  <span className="text-[10px] text-muted-foreground ml-0.5">{m.unit}</span>
                </p>
                {delta != null && (
                  <div className={`mt-1 flex items-center gap-0.5 text-[10px] ${isGood ? "text-emerald-400" : "text-rose-400"}`}>
                    {delta === 0 ? <Minus className="h-2.5 w-2.5" /> : delta < 0 ? <TrendingDown className="h-2.5 w-2.5" /> : <TrendingUp className="h-2.5 w-2.5" />}
                    {delta > 0 ? "+" : ""}{delta.toFixed(m.decimals)}{m.unit}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </Section>

      {/* Chart */}
      {bioData.length >= 2 && (
        <Section title={`${activeConfig.label} ao longo do tempo`}>
          <Card className="p-3">
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                  <XAxis
                    dataKey="date"
                    tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => {
                      const parts = val.split("-");
                      return `${parts[2]}/${parts[1]}`;
                    }}
                  />
                  <YAxis
                    domain={domain}
                    tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => `${val}`}
                    width={40}
                  />
                  {latest && (
                    <ReferenceLine
                      y={latest[activeMetric] as number}
                      stroke={activeConfig.color}
                      strokeDasharray="3 3"
                      strokeOpacity={0.3}
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke={activeConfig.color}
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: activeConfig.color, strokeWidth: 0 }}
                    activeDot={{ r: 6, fill: activeConfig.color, stroke: "var(--color-background)", strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex items-center justify-between px-1 text-[10px] text-muted-foreground">
              <span>{bioData.length} registros</span>
              <span>
                {activeConfig.label}: {(latest?.[activeMetric] as number)?.toFixed(activeConfig.decimals) ?? "—"}{activeConfig.unit}
              </span>
            </div>
          </Card>
        </Section>
      )}

      {/* Extra bio stats */}
      {latest && (
        <Section title="Detalhes do ultimo exame">
          <Card>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              {latest.fatKg != null && <BioDetail label="Gordura" value={`${latest.fatKg}kg`} />}
              {latest.bmr != null && <BioDetail label="TMB" value={`${latest.bmr}kcal`} />}
              {latest.visceralFat != null && <BioDetail label="G. Visceral" value={String(latest.visceralFat)} warn={latest.visceralFat > 12} />}
              {latest.bmi != null && <BioDetail label="IMC" value={String(latest.bmi)} />}
              {latest.waterPct != null && <BioDetail label="Agua" value={`${latest.waterPct}%`} />}
              <BioDetail label="Data" value={formatDate(latest.date)} />
            </div>
          </Card>
        </Section>
      )}

      {/* Fat loss prediction */}
      {fatLossPrediction && (
        <Section title="Previsao de perda">
          <Card>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Deficit diario</p>
                <p className="mt-0.5 text-lg font-semibold text-accent">{fatLossPrediction.deficit} kcal</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Perda semanal</p>
                <p className="mt-0.5 text-lg font-semibold text-accent">{fatLossPrediction.weeklyKg.toFixed(2)} kg</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground border-t border-border/40 pt-3">
              Baseado em {fatLossPrediction.workoutDays} treinos/sem e {fatLossPrediction.avgCalories} kcal/dia de media.
            </p>
          </Card>
        </Section>
      )}
    </div>
  );
}

function BioDetail({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`mt-0.5 text-sm font-medium ${warn ? "text-destructive" : ""}`}>{value}</p>
    </div>
  );
}

function formatDate(date: string) {
  const [, m, d] = date.split("-");
  return `${d}/${m}`;
}
