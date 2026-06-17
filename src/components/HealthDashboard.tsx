import { useMemo } from "react";
import { useStore } from "../lib/store";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Card, Section } from "@/components/AppShell";

export function HealthDashboard() {
  const bioHistory = useStore((s) => s.bioimpedanceHistory);
  const meals = useStore((s) => s.meals);
  const workouts = useStore((s) => s.workouts);

  // Prepara os dados do gráfico ordenados por data
  const bioData = useMemo(() => {
    return [...bioHistory].sort((a, b) => a.date.localeCompare(b.date));
  }, [bioHistory]);

  // Lógica de previsão de perda de gordura
  const fatLossPrediction = useMemo(() => {
    if (bioData.length === 0) {
      return "Adicione dados de bioimpedância para gerar uma previsão.";
    }

    const latestBio = bioData[bioData.length - 1];
    if (!latestBio.bmr) {
      return "Sua última bioimpedância não possui TMB (Taxa Metabólica Basal) registrada.";
    }

    // Pega as datas dos últimos 7 dias
    const today = new Date();
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      return d.toISOString().slice(0, 10);
    });

    // Calcula a média calórica consumida nos últimos 7 dias
    const recentMeals = meals.filter((m) => last7Days.includes(m.date));
    const totalCalories = recentMeals.reduce((acc, m) => acc + m.calories, 0);
    // Se não tiver refeições registradas, assume a meta de calorias (ou a TMB para não quebrar o cálculo)
    const avgCalories = recentMeals.length > 0 ? totalCalories / 7 : latestBio.bmr;

    // Conta os dias treinados nos últimos 7 dias para descobrir o Fator de Atividade
    const recentWorkouts = workouts.filter((w) => last7Days.includes(w.date));
    const workoutDays = new Set(recentWorkouts.map((w) => w.date)).size;

    let activityFactor = 1.2; // Sedentário
    if (workoutDays >= 5) activityFactor = 1.55; // Muito ativo
    else if (workoutDays >= 3) activityFactor = 1.375; // Levemente ativo

    // TDEE (Gasto Energético Total Diário)
    const estimatedTDEE = latestBio.bmr * activityFactor;
    
    // Déficit diário
    const deficit = estimatedTDEE - avgCalories;

    if (deficit <= 0) {
      return "Você está em superávit ou manutenção calórica. Não há previsão de perda de gordura no momento.";
    }

    // 1kg de gordura equivale a aproximadamente 7700 kcal
    const weeklyFatLossKg = (deficit * 7) / 7700;

    return `Com base nos seus treinos (${workoutDays} dias/semana) e na sua alimentação recente (média de ${Math.round(avgCalories)} kcal/dia), seu déficit calórico estimado é de ${Math.round(deficit)} kcal/dia.
    Você deve perder cerca de ${weeklyFatLossKg.toFixed(2)} kg de gordura por semana.`;
  }, [bioData, meals, workouts]);

  return (
    <div className="flex flex-col gap-6">
      <Section title="🔮 Previsão de Perda de Gordura">
        <Card>
          <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
            {fatLossPrediction}
          </p>
        </Card>
      </Section>

      <Section title="📈 Evolução Corporal">
        <Card className="h-96 p-6">
        {bioData.length >= 2 ? (
            <ResponsiveContainer width="100%" height="100%" className="-ml-6">
            <LineChart data={bioData} margin={{ top: 5, right: 30, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis
                dataKey="date"
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                  tickLine={{ stroke: "hsl(var(--muted-foreground))" }}
                  axisLine={{ stroke: "hsl(var(--border))" }}
                tickFormatter={(val) => {
                  const [y, m, d] = val.split('-');
                  return `${d}/${m}`;
                }}
              />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                  tickLine={{ stroke: "hsl(var(--muted-foreground))" }}
                  axisLine={{ stroke: "hsl(var(--border))" }}
                  unit="kg"
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                  tickLine={{ stroke: "hsl(var(--muted-foreground))" }}
                  axisLine={{ stroke: "hsl(var(--border))" }}
                  unit="%"
                />
              <Tooltip
                  contentStyle={{
                    borderRadius: "var(--radius)",
                    borderColor: "hsl(var(--border))",
                    backgroundColor: "hsl(var(--background))",
                  }}
              />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="weight"
                name="Peso"
                stroke="#6366f1"
                strokeWidth={2}
                activeDot={{ r: 6 }}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="muscleKg"
                name="Massa Muscular"
                stroke="#10b981"
                strokeWidth={2}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="fatPct"
                name="Gordura"
                stroke="#f43f5e"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center text-gray-400">
            Adicione pelo menos 2 registros de bioimpedância para visualizar o gráfico.
          </div>
        )}
        </Card>
      </Section>
    </div>
  );
}