//#region node_modules/.nitro/vite/services/ssr/assets/groq-CTwOjHtr.js
var GROQ_API_KEY = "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";
var GROQ_MODEL_FAST = "llama-3.1-8b-instant";
var GROQ_MODEL_SMART = "llama-3.3-70b-versatile";
async function chatWith(model, messages) {
	const resp = await fetch("https://api.groq.com/openai/v1/chat/completions", {
		method: "POST",
		headers: {
			Authorization: `Bearer ${GROQ_API_KEY}`,
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			model,
			messages,
			temperature: .3
		})
	});
	if (!resp.ok) throw new Error(`Groq error ${resp.status}`);
	return (await resp.json()).choices[0].message.content;
}
var chat = (messages) => chatWith(GROQ_MODEL_FAST, messages);
async function estimateMacros(mealDescription) {
	const json = (await chat([{
		role: "system",
		content: "Você é um nutricionista especializado. Estime macronutrientes de refeições com precisão. Responda APENAS com JSON válido, sem markdown nem explicações."
	}, {
		role: "user",
		content: `Estime os macronutrientes para: "${mealDescription}"\nResponda exatamente neste formato JSON:\n{"calories":<number>,"protein":<number>,"carbs":<number>,"fat":<number>}`
	}])).match(/\{[\s\S]*\}/)?.[0];
	if (!json) throw new Error("Resposta inválida da IA");
	return JSON.parse(json);
}
async function analyzeDiet(meals, totals) {
	return chat([{
		role: "system",
		content: "Você é um nutricionista. Dê análises curtas, diretas e práticas em português. Máximo 3 frases."
	}, {
		role: "user",
		content: `Analise minha alimentação de hoje:\n${meals.map((m) => `- ${m.name}: ${m.calories}kcal | P:${m.protein}g C:${m.carbs}g G:${m.fat}g`).join("\n")}\n\nTotal: ${totals.cal}kcal | P:${totals.p}g C:${totals.c}g G:${totals.f}g\n\nDê uma análise rápida: qualidade geral, ponto positivo e o que melhorar.`
	}]);
}
async function parseBioimpedancePdf(pdfText) {
	const json = (await chatWith(GROQ_MODEL_SMART, [{
		role: "system",
		content: "Você é um especialista em extração de dados de exames InBody e bioimpedância. Extraia com precisão os valores numéricos. Responda APENAS com JSON válido, sem markdown nem explicações."
	}, {
		role: "user",
		content: `Extraia os dados de bioimpedância deste texto de exame:\n\n${pdfText}\n\nResponda exatamente neste formato JSON (use null para campos não encontrados):\n{"weight":null,"muscleKg":null,"fatPct":null,"fatKg":null,"waterPct":null,"visceralFat":null,"bmr":null,"bmi":null,"date":null}\n\nRegras de extração:\n- weight = Peso total em kg\n- muscleKg = Massa Muscular Esquelética em kg (NÃO massa magra total, NÃO proteína)\n- fatPct = PGC (Percentual de Gordura Corporal)\n- fatKg = Massa de gordura em kg\n- waterPct = calcule (Água corporal total em L / Peso kg * 100), arredonde 1 casa\n- visceralFat = Nível de Gordura Visceral (número inteiro)\n- bmr = Taxa metabólica basal em kcal\n- bmi = IMC (Índice de Massa Corporal)\n- date = data do exame em formato YYYY-MM-DD`
	}])).match(/\{[\s\S]*\}/)?.[0];
	if (!json) throw new Error("Não foi possível extrair dados do PDF");
	return JSON.parse(json);
}
async function coachHealth(params) {
	return chat([{
		role: "system",
		content: "Você é um treinador pessoal e nutricionista de elite. Seja direto, honesto e empático — sem passar a mão na cabeça. Comemore vitórias mas seja rigoroso quando necessário. Use emojis para dar ritmo. Responda em português brasileiro."
	}, {
		role: "user",
		content: `Analise meu progresso e dê um relatório de coach completo:\n\n${[
			`Peso atual: ${params.weight ? `${params.weight}kg` : "não informado"}`,
			`Massa muscular: ${params.muscleKg ? `${params.muscleKg}kg` : "não informada"}`,
			`% Gordura: ${params.fatPct !== void 0 ? `${params.fatPct}%` : "não informada"}`,
			`TMB: ${params.bmr ? `${params.bmr}kcal` : "não informada"}`,
			`Meta calórica: ${params.calorieGoal}kcal`,
			`Calorias consumidas hoje: ${params.todayCalories}kcal`,
			`Proteína hoje: ${params.todayProtein}g`,
			`Água hoje: ${params.todayWater}L`,
			`Treinos nesta semana: ${params.workoutDaysThisWeek} dias`,
			params.bioNotes ? `Obs do exame: ${params.bioNotes}` : null
		].filter(Boolean).join("\n")}\n\nEstruture em: 📊 Placar do dia | 🥩 Nutrição | 💪 Treino | ⚠️ Alertas (se houver) | ✅ Próximos passos. Seja específico e prático, baseado nos meus dados reais.`
	}]);
}
var _translationCache = {};
async function translateExerciseNames(names) {
	if (names.length === 0) return {};
	const uncached = names.filter((n) => !_translationCache[n]);
	if (uncached.length > 0) {
		const BATCH = 30;
		for (let i = 0; i < uncached.length; i += BATCH) {
			const batch = uncached.slice(i, i + BATCH);
			const indexed = batch.map((n, idx) => `${idx + 1}|${n}`).join("\n");
			try {
				const match = (await chatWith(GROQ_MODEL_SMART, [{
					role: "system",
					content: "Você é um especialista em musculação brasileira. Traduza nomes de exercícios do inglês para o português brasileiro usando a terminologia real de academias. Receba cada exercício no formato \"índice|nome_original\" e responda com JSON: {\"nome_original\": \"tradução_em_portugues\"}. Use o nome original EXATO como chave. Sem markdown, sem texto fora do JSON."
				}, {
					role: "user",
					content: `Traduza os exercícios abaixo. Use o nome original exato como chave JSON:\n\n${indexed}\n\nExemplo de saída: {"Barbell Bench Press":"Supino com Barra","Pull-up":"Barra Fixa"}`
				}])).match(/\{[\s\S]*\}/)?.[0];
				if (match) {
					const parsed = JSON.parse(match);
					const lowerParsed = {};
					for (const [k, v] of Object.entries(parsed)) lowerParsed[k.toLowerCase().trim()] = v;
					for (const originalName of batch) {
						const key = originalName.toLowerCase().trim();
						const translation = lowerParsed[key];
						if (translation && translation.toLowerCase().trim() !== key) _translationCache[originalName] = translation;
					}
				}
			} catch (err) {
				console.error("[translateExerciseNames] batch failed:", err);
			}
		}
	}
	return Object.fromEntries(names.filter((n) => _translationCache[n]).map((n) => [n, _translationCache[n]]));
}
//#endregion
export { translateExerciseNames as a, parseBioimpedancePdf as i, coachHealth as n, estimateMacros as r, analyzeDiet as t };
