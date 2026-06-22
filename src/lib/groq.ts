const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY as string;
const GROQ_MODEL_FAST = "llama-3.1-8b-instant";
const GROQ_MODEL_SMART = "llama-3.3-70b-versatile";

async function chatWith(model: string, messages: { role: "user" | "system"; content: string }[]): Promise<string> {
  const resp = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${GROQ_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model, messages, temperature: 0.3 }),
  });
  if (!resp.ok) throw new Error(`Groq error ${resp.status}`);
  const data = await resp.json();
  return data.choices[0].message.content as string;
}

const chat = (messages: { role: "user" | "system"; content: string }[]) =>
  chatWith(GROQ_MODEL_FAST, messages);

export type MacroResult = { calories: number; protein: number; carbs: number; fat: number };

export async function estimateMacros(mealDescription: string): Promise<MacroResult> {
  const content = await chat([
    {
      role: "system",
      content:
        "Você é um nutricionista especializado. Estime macronutrientes de refeições com precisão. Responda APENAS com JSON válido, sem markdown nem explicações.",
    },
    {
      role: "user",
      content: `Estime os macronutrientes para: "${mealDescription}"\nResponda exatamente neste formato JSON:\n{"calories":<number>,"protein":<number>,"carbs":<number>,"fat":<number>}`,
    },
  ]);
  const json = content.match(/\{[\s\S]*\}/)?.[0];
  if (!json) throw new Error("Resposta inválida da IA");
  return JSON.parse(json) as MacroResult;
}

export type MealSummary = { name: string; calories: number; protein: number; carbs: number; fat: number };

export async function analyzeDiet(meals: MealSummary[], totals: { cal: number; p: number; c: number; f: number }): Promise<string> {
  const list = meals.map((m) => `- ${m.name}: ${m.calories}kcal | P:${m.protein}g C:${m.carbs}g G:${m.fat}g`).join("\n");
  return chat([
    {
      role: "system",
      content:
        "Você é um nutricionista. Dê análises curtas, diretas e práticas em português. Máximo 3 frases.",
    },
    {
      role: "user",
      content: `Analise minha alimentação de hoje:\n${list}\n\nTotal: ${totals.cal}kcal | P:${totals.p}g C:${totals.c}g G:${totals.f}g\n\nDê uma análise rápida: qualidade geral, ponto positivo e o que melhorar.`,
    },
  ]);
}

export type BioimpedanceData = {
  weight?: number | null;
  muscleKg?: number | null;
  fatPct?: number | null;
  fatKg?: number | null;
  waterPct?: number | null;
  visceralFat?: number | null;
  bmr?: number | null;
  bmi?: number | null;
  date?: string | null;
};

export async function parseBioimpedancePdf(pdfText: string): Promise<BioimpedanceData> {
  const content = await chatWith(GROQ_MODEL_SMART, [
    {
      role: "system",
      content:
        "Você é um especialista em extração de dados de exames InBody e bioimpedância. Extraia com precisão os valores numéricos. Responda APENAS com JSON válido, sem markdown nem explicações.",
    },
    {
      role: "user",
      content: `Extraia os dados de bioimpedância deste texto de exame:\n\n${pdfText}\n\nResponda exatamente neste formato JSON (use null para campos não encontrados):\n{"weight":null,"muscleKg":null,"fatPct":null,"fatKg":null,"waterPct":null,"visceralFat":null,"bmr":null,"bmi":null,"date":null}\n\nRegras de extração:\n- weight = Peso total em kg\n- muscleKg = Massa Muscular Esquelética em kg (NÃO massa magra total, NÃO proteína)\n- fatPct = PGC (Percentual de Gordura Corporal)\n- fatKg = Massa de gordura em kg\n- waterPct = calcule (Água corporal total em L / Peso kg * 100), arredonde 1 casa\n- visceralFat = Nível de Gordura Visceral (número inteiro)\n- bmr = Taxa metabólica basal em kcal\n- bmi = IMC (Índice de Massa Corporal)\n- date = data do exame em formato YYYY-MM-DD`,
    },
  ]);
  const json = content.match(/\{[\s\S]*\}/)?.[0];
  if (!json) throw new Error("Não foi possível extrair dados do PDF");
  return JSON.parse(json) as BioimpedanceData;
}

export async function coachHealth(params: {
  weight?: number;
  muscleKg?: number;
  fatPct?: number;
  bmr?: number;
  calorieGoal: number;
  todayCalories: number;
  todayProtein: number;
  todayWater: number;
  workoutDaysThisWeek: number;
  bioNotes?: string;
}): Promise<string> {
  const ctx = [
    `Peso atual: ${params.weight ? `${params.weight}kg` : "não informado"}`,
    `Massa muscular: ${params.muscleKg ? `${params.muscleKg}kg` : "não informada"}`,
    `% Gordura: ${params.fatPct !== undefined ? `${params.fatPct}%` : "não informada"}`,
    `TMB: ${params.bmr ? `${params.bmr}kcal` : "não informada"}`,
    `Meta calórica: ${params.calorieGoal}kcal`,
    `Calorias consumidas hoje: ${params.todayCalories}kcal`,
    `Proteína hoje: ${params.todayProtein}g`,
    `Água hoje: ${params.todayWater}L`,
    `Treinos nesta semana: ${params.workoutDaysThisWeek} dias`,
    params.bioNotes ? `Obs do exame: ${params.bioNotes}` : null,
  ].filter(Boolean).join("\n");

  return chat([
    {
      role: "system",
      content:
        "Você é um treinador pessoal e nutricionista de elite. Seja direto, honesto e empático — sem passar a mão na cabeça. Comemore vitórias mas seja rigoroso quando necessário. Use emojis para dar ritmo. Responda em português brasileiro.",
    },
    {
      role: "user",
      content: `Analise meu progresso e dê um relatório de coach completo:\n\n${ctx}\n\nEstruture em: 📊 Placar do dia | 🥩 Nutrição | 💪 Treino | ⚠️ Alertas (se houver) | ✅ Próximos passos. Seja específico e prático, baseado nos meus dados reais.`,
    },
  ]);
}

export type WorkoutEntry = { exercise: string; sets: number; reps: number; load: number };

export type CalorieResult = { range: string; note: string };

export async function estimateWorkoutCalories(params: {
  entries: WorkoutEntry[];
  durationMin: number;
  weight?: number;
  heightCm?: number;
  age?: number;
  sex?: string;
}): Promise<CalorieResult> {
  const { entries, durationMin, weight, heightCm, age, sex } = params;
  const totalVolume = entries.reduce((s, e) => s + e.sets * e.reps * e.load, 0);
  const restMin = Math.round(durationMin * 0.45);
  const muscles = [...new Set(entries.map((e) => e.exercise))].join(", ");
  const list = entries.map((e) => `- ${e.exercise}: ${e.sets}×${e.reps} · ${e.load}kg`).join("\n");

  const content = await chatWith(GROQ_MODEL_SMART, [
    {
      role: "system",
      content:
        "Você é um fisiologista do exercício especialista. Calcule gastos calóricos de treino de musculação com precisão científica. Responda APENAS com JSON válido: {\"range\":\"X-Ykcal\",\"note\":\"justificativa em 2-3 frases\"}. Sem markdown, sem texto fora do JSON.",
    },
    {
      role: "user",
      content: `Atue como um fisiologista do exercício. Calcule uma estimativa realista do meu gasto calórico neste treino de musculação, ignorando as estimativas genéricas de aplicativos.

Meus dados:
Peso: ${weight ? `${weight}kg` : "não informado"}
Altura: ${heightCm ? `${heightCm}cm` : "não informada"}
Sexo: ${sex ?? "não informado"}
Idade: ${age ? `${age} anos` : "não informada"}

Dados do treino:
Músculos Alvo: ${muscles}
Exercícios realizados:
${list}
Duração Total: ${durationMin} min
Tempo em Descanso: ~${restMin} min (estimado — ~45% da duração)
Volume Total Levantado (Carga): ${totalVolume}kg

Regras para o cálculo:
Não use METs de 'musculação leve'. Considere a densidade do meu treino cruzando o volume total levantado com o tempo de duração. Leve em consideração o trabalho sistêmico exigido para o meu corpo estabilizar e mover essa carga. Me dê a resposta em uma faixa estimada e justifique brevemente o motivo do cálculo. Ignore respostas com valores irrisórios para altos volumes de carga.

Responda APENAS neste formato JSON exato: {"range":"X-Ykcal","note":"justificativa"}`,
    },
  ]);
  const json = content.match(/\{[\s\S]*\}/)?.[0];
  if (!json) throw new Error("Resposta inválida da IA");
  return JSON.parse(json) as CalorieResult;
}

// Session-level cache so we don't re-translate between renders
const _translationCache: Record<string, string> = {};

export async function translateExerciseNames(
  names: string[],
): Promise<Record<string, string>> {
  if (names.length === 0) return {};

  const uncached = names.filter((n) => !_translationCache[n]);

  if (uncached.length > 0) {
    // Send in batches of 30 to avoid token limits
    const BATCH = 30;
    for (let i = 0; i < uncached.length; i += BATCH) {
      const batch = uncached.slice(i, i + BATCH);
      const indexed = batch.map((n, idx) => `${idx + 1}|${n}`).join("\n");
      try {
        const result = await chatWith(GROQ_MODEL_SMART, [
          {
            role: "system",
            content:
              "Você é um especialista em musculação brasileira. Traduza nomes de exercícios do inglês para o português brasileiro usando a terminologia real de academias. " +
              "Receba cada exercício no formato \"índice|nome_original\" e responda com JSON: {\"nome_original\": \"tradução_em_portugues\"}. " +
              "Use o nome original EXATO como chave. Sem markdown, sem texto fora do JSON.",
          },
          {
            role: "user",
            content: `Traduza os exercícios abaixo. Use o nome original exato como chave JSON:\n\n${indexed}\n\nExemplo de saída: {"Barbell Bench Press":"Supino com Barra","Pull-up":"Barra Fixa"}`,
          },
        ]);

        const match = result.match(/\{[\s\S]*\}/)?.[0];
        if (match) {
          const parsed = JSON.parse(match) as Record<string, string>;
          // Case-insensitive key matching to handle model inconsistencies
          const lowerParsed: Record<string, string> = {};
          for (const [k, v] of Object.entries(parsed)) {
            lowerParsed[k.toLowerCase().trim()] = v;
          }
          for (const originalName of batch) {
            const key = originalName.toLowerCase().trim();
            const translation = lowerParsed[key];
            // Only store if it's a real translation (not identical to original)
            if (translation && translation.toLowerCase().trim() !== key) {
              _translationCache[originalName] = translation;
            }
          }
        }
      } catch (err) {
        console.error("[translateExerciseNames] batch failed:", err);
      }
    }
  }

  // Return only entries that were actually translated
  return Object.fromEntries(
    names
      .filter((n) => _translationCache[n])
      .map((n) => [n, _translationCache[n]]),
  );
}
