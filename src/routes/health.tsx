import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Plus, X, Sparkles, Loader2, Trash2, FileText, CheckCircle2, User } from "lucide-react";
import { AppShell, Card, Section } from "@/components/AppShell";
import { useStore, todayKey, type BioimpedanceReading } from "@/lib/store";
import { coachHealth, parseBioimpedancePdf } from "@/lib/groq";
import { extractPdfText } from "@/lib/pdfReader";

export const Route = createFileRoute("/health")({
  head: () => ({ meta: [{ title: "Saúde — Nordic" }] }),
  component: HealthPage,
});

function HealthPage() {
  const date = todayKey();

  const weightLog = useStore((s) => s.weightLog);
  const medications = useStore((s) => s.medications);
  const medicationLog = useStore((s) => s.medicationLog);
  const bioimpedanceHistory = useStore((s) => s.bioimpedanceHistory);
  const calorieGoal = useStore((s) => s.calorieGoal);
  const meals = useStore((s) => s.meals);
  const water = useStore((s) => s.water);
  const workouts = useStore((s) => s.workouts);

  const profile = useStore((s) => s.profile);
  const updateProfile = useStore((s) => s.updateProfile);

  const logWeight = useStore((s) => s.logWeight);
  const toggleMedDose = useStore((s) => s.toggleMedDose);
  const addMedication = useStore((s) => s.addMedication);
  const removeMedication = useStore((s) => s.removeMedication);
  const addBioReading = useStore((s) => s.addBioReading);
  const removeBioReading = useStore((s) => s.removeBioReading);
  const setCalorieGoal = useStore((s) => s.setCalorieGoal);

  const [ageInput, setAgeInput] = useState(String(profile.age ?? ""));
  const [heightInput, setHeightInput] = useState(String(profile.heightCm ?? ""));
  const [weightInput, setWeightInput] = useState(String(weightLog[date] ?? ""));
  const [calorieGoalInput, setCalorieGoalInput] = useState(String(calorieGoal));
  const [showMedForm, setShowMedForm] = useState(false);
  const [newMed, setNewMed] = useState({ name: "", dosage: "", timesPerDay: 1 });
  const [showBioForm, setShowBioForm] = useState(false);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const todayMeals = meals.filter((m) => m.date === date);
  const todayCalories = todayMeals.reduce((s, m) => s + m.calories, 0);
  const todayProtein = todayMeals.reduce((s, m) => s + m.protein, 0);

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  weekStart.setHours(0, 0, 0, 0);
  const trainedThisWeek = new Set(
    workouts.filter((w) => new Date(w.date + "T00:00:00") >= weekStart).map((w) => w.date),
  ).size;

  const sortedBio = [...bioimpedanceHistory].sort((a, b) => b.date.localeCompare(a.date));
  const latestBio = sortedBio[0];

  useEffect(() => {
    if (latestBio?.bmr && calorieGoal !== latestBio.bmr) {
      setCalorieGoal(latestBio.bmr);
      setCalorieGoalInput(String(latestBio.bmr));
    }
  }, [latestBio?.bmr]); // eslint-disable-line react-hooks/exhaustive-deps

  const calorieDiff = todayCalories - calorieGoal;
  const calorieProgress = calorieGoal > 0 ? Math.min((todayCalories / calorieGoal) * 100, 100) : 0;

  const handleAiCoach = async () => {
    setAiLoading(true);
    setAiReport(null);
    try {
      const report = await coachHealth({
        weight: weightLog[date] ?? latestBio?.weight,
        muscleKg: latestBio?.muscleKg,
        fatPct: latestBio?.fatPct,
        bmr: latestBio?.bmr,
        calorieGoal,
        todayCalories,
        todayProtein,
        todayWater: water[date] ?? 0,
        workoutDaysThisWeek: trainedThisWeek,
        bioNotes: latestBio?.notes,
      });
      setAiReport(report);
    } catch {
      setAiReport("Erro ao consultar o coach. Tente novamente.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <AppShell title="Saúde">
      {/* Profile */}
      <Section title="Meu Perfil">
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <User className="h-4 w-4 text-accent" />
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Dados pessoais</span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Idade</label>
              <div className="flex items-baseline gap-1">
                <input
                  type="number"
                  value={ageInput}
                  onChange={(e) => setAgeInput(e.target.value)}
                  onBlur={() => {
                    const v = parseInt(ageInput);
                    if (!isNaN(v) && v > 0) updateProfile({ age: v });
                  }}
                  placeholder="—"
                  className="mt-1 w-full border-b border-border bg-transparent py-1.5 text-lg font-medium outline-none focus:border-accent"
                />
                <span className="text-xs text-muted-foreground shrink-0">anos</span>
              </div>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Altura</label>
              <div className="flex items-baseline gap-1">
                <input
                  type="number"
                  value={heightInput}
                  onChange={(e) => setHeightInput(e.target.value)}
                  onBlur={() => {
                    const v = parseInt(heightInput);
                    if (!isNaN(v) && v > 0) updateProfile({ heightCm: v });
                  }}
                  placeholder="—"
                  className="mt-1 w-full border-b border-border bg-transparent py-1.5 text-lg font-medium outline-none focus:border-accent"
                />
                <span className="text-xs text-muted-foreground shrink-0">cm</span>
              </div>
            </div>
          </div>
          <div className="mt-4">
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Sexo</label>
            <div className="mt-2 flex gap-2">
              {(["masculino", "feminino"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => updateProfile({ sex: s })}
                  className={`flex-1 rounded-lg border py-2 text-xs font-medium capitalize transition-colors ${
                    profile.sex === s
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-border text-muted-foreground hover:border-accent/40"
                  }`}
                >
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>
          {(profile.age || profile.heightCm || profile.sex) && (
            <p className="mt-3 text-[10px] text-muted-foreground border-t border-border/40 pt-2">
              Esses dados são usados para calcular o gasto calórico nos treinos.
            </p>
          )}
        </Card>
      </Section>

      {/* Weight */}
      <Section title="Peso corporal">
        <Card>
          <div className="flex items-end justify-between">
            <div>
              <p className="mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">Hoje</p>
              <div className="flex items-baseline gap-1.5">
                <input
                  type="number"
                  step="0.1"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  onBlur={() => {
                    const kg = parseFloat(weightInput);
                    if (!isNaN(kg) && kg > 0) logWeight(date, kg);
                  }}
                  placeholder="—"
                  className="w-24 border-b border-border bg-transparent text-3xl font-medium outline-none focus:border-accent"
                />
                <span className="text-sm text-muted-foreground">kg</span>
              </div>
            </div>
            {latestBio && (
              <div className="text-right">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Última bio</p>
                <p className="mt-0.5 text-lg font-medium">{latestBio.weight} kg</p>
                <p className="text-[10px] text-muted-foreground">{latestBio.date}</p>
              </div>
            )}
          </div>

          {Object.keys(weightLog).length > 1 && (
            <div className="mt-4 space-y-1 border-t border-border/40 pt-3">
              {Object.entries(weightLog)
                .sort(([a], [b]) => b.localeCompare(a))
                .slice(0, 7)
                .map(([d, kg]) => (
                  <div key={d} className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{d}</span>
                    <span className={d === date ? "font-medium text-accent" : ""}>{kg} kg</span>
                  </div>
                ))}
            </div>
          )}
        </Card>
      </Section>

      {/* Calories */}
      <Section title="Calorias">
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">
                Meta diária {latestBio?.bmr ? "(TMB)" : ""}
              </p>
              <div className="flex items-baseline gap-1.5">
                <input
                  type="number"
                  value={calorieGoalInput}
                  onChange={(e) => setCalorieGoalInput(e.target.value)}
                  onBlur={() => {
                    const kcal = parseInt(calorieGoalInput);
                    if (!isNaN(kcal) && kcal > 0) setCalorieGoal(kcal);
                  }}
                  className="w-20 border-b border-border bg-transparent text-2xl font-medium outline-none focus:border-accent"
                />
                <span className="text-sm text-muted-foreground">kcal</span>
              </div>
            </div>
            <div className="text-right">
              <p className="mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">Consumido hoje</p>
              <p className="text-2xl font-medium">{todayCalories}</p>
              <p className="text-xs text-muted-foreground">kcal</p>
            </div>
          </div>

          {calorieGoal > 0 && (
            <div className="mt-4 space-y-2">
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full transition-all ${calorieDiff > 0 ? "bg-destructive" : "bg-accent"}`}
                  style={{ width: `${calorieProgress}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{Math.round(calorieProgress)}% da meta</span>
                <span className={calorieDiff > 0 ? "text-destructive" : "text-accent"}>
                  {calorieDiff > 0 ? `+${calorieDiff}` : calorieDiff} kcal
                </span>
              </div>
              <div className="flex gap-4 border-t border-border/40 pt-3 text-xs text-muted-foreground">
                <span>Proteína: <span className="font-medium text-foreground">{todayProtein}g</span></span>
                <span>Água: <span className="font-medium text-foreground">{water[date] ?? 0}L</span></span>
                <span>Treinos: <span className="font-medium text-foreground">{trainedThisWeek}/sem</span></span>
              </div>
            </div>
          )}
        </Card>
      </Section>

      {/* Bioimpedance */}
      <Section
        title="Bioimpedância"
        action={
          <button
            onClick={() => setShowBioForm(true)}
            className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-accent hover:opacity-80"
          >
            <Plus className="h-3 w-3" /> Adicionar
          </button>
        }
      >
        {latestBio ? (
          <Card>
            <div className="mb-3 flex items-start justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Último exame</p>
                <p className="mt-0.5 text-sm font-medium">{latestBio.date}</p>
              </div>
              <button onClick={() => removeBioReading(latestBio.id)} className="text-muted-foreground hover:text-destructive">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <BioStat label="Peso" value={`${latestBio.weight}kg`} />
              <BioStat label="Músculo" value={`${latestBio.muscleKg}kg`} accent />
              <BioStat label="Gordura" value={`${latestBio.fatPct}%`} />
              {latestBio.fatKg !== undefined && <BioStat label="Gord. (kg)" value={`${latestBio.fatKg}kg`} />}
              {latestBio.bmr !== undefined && <BioStat label="TMB" value={`${latestBio.bmr}kcal`} />}
              {latestBio.visceralFat !== undefined && <BioStat label="G. Visceral" value={String(latestBio.visceralFat)} />}
              {latestBio.waterPct !== undefined && <BioStat label="% Água" value={`${latestBio.waterPct}%`} />}
              {latestBio.bmi !== undefined && <BioStat label="IMC" value={String(latestBio.bmi)} />}
            </div>
            {latestBio.notes && (
              <p className="mt-3 border-t border-border/40 pt-3 text-xs text-muted-foreground">
                {latestBio.notes}
              </p>
            )}
          </Card>
        ) : (
          <button
            onClick={() => setShowBioForm(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 py-8 text-sm text-muted-foreground hover:text-foreground"
          >
            <Plus className="h-4 w-4" /> Inserir dados de bioimpedância
          </button>
        )}

        {sortedBio.length > 1 && (
          <div className="mt-2 space-y-2">
            {sortedBio.slice(1).map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-xl border border-border/40 px-4 py-3">
                <p className="text-xs text-muted-foreground">{r.date}</p>
                <div className="flex items-center gap-3 text-xs">
                  <span>{r.weight}kg</span>
                  <span className="text-accent">{r.muscleKg}kg músculo</span>
                  <span>{r.fatPct}% gord.</span>
                </div>
                <button onClick={() => removeBioReading(r.id)} className="text-muted-foreground hover:text-destructive">
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Medications */}
      <Section
        title="Medicação"
        action={
          <button
            onClick={() => setShowMedForm((v) => !v)}
            className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-accent hover:opacity-80"
          >
            <Plus className="h-3 w-3" /> Nova
          </button>
        }
      >
        {showMedForm && (
          <Card className="mb-2">
            <div className="space-y-3">
              <input
                value={newMed.name}
                onChange={(e) => setNewMed({ ...newMed, name: e.target.value })}
                placeholder="Nome do medicamento"
                autoFocus
                className="w-full border-b border-border bg-transparent py-1 text-sm outline-none focus:border-accent"
              />
              <div className="flex gap-3">
                <input
                  value={newMed.dosage}
                  onChange={(e) => setNewMed({ ...newMed, dosage: e.target.value })}
                  placeholder="Dosagem (ex: 500mg)"
                  className="flex-1 border-b border-border bg-transparent py-1 text-sm outline-none focus:border-accent"
                />
                <select
                  value={newMed.timesPerDay}
                  onChange={(e) => setNewMed({ ...newMed, timesPerDay: Number(e.target.value) })}
                  className="border-b border-border bg-background py-1 text-sm outline-none focus:border-accent"
                >
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>{n}x/dia</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    if (!newMed.name.trim()) return;
                    addMedication({ name: newMed.name.trim(), dosage: newMed.dosage.trim(), timesPerDay: newMed.timesPerDay });
                    setNewMed({ name: "", dosage: "", timesPerDay: 1 });
                    setShowMedForm(false);
                  }}
                  className="flex-1 rounded-md bg-accent py-2 text-xs font-medium uppercase tracking-wider text-accent-foreground"
                >
                  Salvar
                </button>
                <button
                  onClick={() => setShowMedForm(false)}
                  className="rounded-md border border-border px-4 py-2 text-xs text-muted-foreground"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </Card>
        )}

        {medications.length === 0 && !showMedForm ? (
          <Card>
            <p className="py-2 text-center text-sm text-muted-foreground">
              Nenhum medicamento cadastrado.
            </p>
          </Card>
        ) : (
          medications.map((med) => {
            const doses = medicationLog[date]?.[med.id] ?? Array(med.timesPerDay).fill(false) as boolean[];
            const doneCount = doses.filter(Boolean).length;
            return (
              <Card key={med.id}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium">{med.name}</p>
                      {med.dosage && (
                        <span className="rounded-full border border-border/60 px-2 py-0.5 text-[10px] text-muted-foreground">
                          {med.dosage}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {doneCount}/{med.timesPerDay} doses hoje
                    </p>
                    <div className="mt-2 flex gap-2">
                      {Array.from({ length: med.timesPerDay }).map((_, i) => (
                        <button
                          key={i}
                          onClick={() => toggleMedDose(date, med.id, i)}
                          className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-medium transition-colors ${
                            doses[i]
                              ? "border-accent bg-accent text-accent-foreground"
                              : "border-border text-muted-foreground hover:border-accent/60"
                          }`}
                        >
                          {i + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => removeMedication(med.id)}
                    className="ml-3 text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })
        )}
      </Section>

      {/* AI Coach */}
      <Section title="Coach IA">
        <Card>
          {aiReport ? (
            <div className="space-y-3">
              <div className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                {aiReport}
              </div>
              <button
                onClick={() => setAiReport(null)}
                className="text-[10px] uppercase tracking-wider text-muted-foreground underline-offset-2 hover:underline"
              >
                Nova análise
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Analisa peso, calorias, proteína, hidratação, treinos e bioimpedância para um diagnóstico completo do seu dia.
              </p>
              <button
                onClick={handleAiCoach}
                disabled={aiLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-accent/30 bg-accent/10 py-3 text-sm font-medium text-accent disabled:opacity-60"
              >
                {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {aiLoading ? "Analisando…" : "Consultar coach IA"}
              </button>
            </div>
          )}
        </Card>
      </Section>

      {showBioForm && (
        <BioForm
          onClose={() => setShowBioForm(false)}
          onSave={(data) => {
            addBioReading(data);
            setShowBioForm(false);
          }}
          defaultDate={date}
        />
      )}
    </AppShell>
  );
}

function BioStat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`mt-0.5 text-sm font-medium ${accent ? "text-accent" : ""}`}>{value}</p>
    </div>
  );
}

type BioFormData = Omit<BioimpedanceReading, "id">;

type FormState = {
  date: string; weight: string; muscleKg: string; fatPct: string;
  fatKg: string; waterPct: string; visceralFat: string; bmr: string; bmi: string; notes: string;
};

function BioForm({
  onClose,
  onSave,
  defaultDate,
}: {
  onClose: () => void;
  onSave: (data: BioFormData) => void;
  defaultDate: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormState>({
    date: defaultDate, weight: "", muscleKg: "", fatPct: "",
    fatKg: "", waterPct: "", visceralFat: "", bmr: "", bmi: "", notes: "",
  });
  const [pdfStatus, setPdfStatus] = useState<"idle" | "reading" | "parsing" | "done" | "error">("idle");
  const [pdfFileName, setPdfFileName] = useState<string | null>(null);

  const field =
    (key: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handlePdfChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfFileName(file.name);
    setPdfStatus("reading");
    try {
      const text = await extractPdfText(file);
      setPdfStatus("parsing");
      const data = await parseBioimpedancePdf(text);
      setForm((prev) => ({
        ...prev,
        date: data.date ?? prev.date,
        weight:      data.weight      != null ? String(data.weight)      : prev.weight,
        muscleKg:    data.muscleKg    != null ? String(data.muscleKg)    : prev.muscleKg,
        fatPct:      data.fatPct      != null ? String(data.fatPct)      : prev.fatPct,
        fatKg:       data.fatKg       != null ? String(data.fatKg)       : prev.fatKg,
        waterPct:    data.waterPct    != null ? String(data.waterPct)    : prev.waterPct,
        visceralFat: data.visceralFat != null ? String(data.visceralFat) : prev.visceralFat,
        bmr:         data.bmr         != null ? String(data.bmr)         : prev.bmr,
        bmi:         data.bmi         != null ? String(data.bmi)         : prev.bmi,
      }));
      setPdfStatus("done");
    } catch {
      setPdfStatus("error");
    }
    // reset input so same file can be re-selected
    e.target.value = "";
  };

  const canSave = form.weight && form.muscleKg && form.fatPct;

  const handleSave = () => {
    if (!canSave) return;
    onSave({
      date: form.date,
      weight: parseFloat(form.weight),
      muscleKg: parseFloat(form.muscleKg),
      fatPct: parseFloat(form.fatPct),
      fatKg: form.fatKg
        ? parseFloat(form.fatKg)
        : Math.round((parseFloat(form.weight) * parseFloat(form.fatPct)) / 100 * 10) / 10,
      waterPct:    form.waterPct    ? parseFloat(form.waterPct)    : undefined,
      visceralFat: form.visceralFat ? parseFloat(form.visceralFat) : undefined,
      bmr:         form.bmr         ? parseFloat(form.bmr)         : undefined,
      bmi:         form.bmi         ? parseFloat(form.bmi)         : undefined,
      notes: form.notes || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-border bg-background">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Bioimpedância</p>
            <h3 className="text-base font-medium">Inserir exame</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* PDF upload */}
          <div>
            <p className="mb-2 text-[10px] uppercase tracking-wider text-muted-foreground">
              Leitura automática por PDF
            </p>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={handlePdfChange}
            />
            <button
              onClick={() => fileRef.current?.click()}
              disabled={pdfStatus === "reading" || pdfStatus === "parsing"}
              className={`flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-sm transition-colors disabled:opacity-60 ${
                pdfStatus === "done"
                  ? "border-accent/40 bg-accent/10 text-accent"
                  : pdfStatus === "error"
                    ? "border-destructive/40 bg-destructive/10 text-destructive"
                    : "border-border/60 text-muted-foreground hover:border-accent/50 hover:text-foreground"
              }`}
            >
              {pdfStatus === "reading" && <><Loader2 className="h-4 w-4 animate-spin" /> Lendo PDF…</>}
              {pdfStatus === "parsing" && <><Loader2 className="h-4 w-4 animate-spin" /> IA extraindo dados…</>}
              {pdfStatus === "done"    && <><CheckCircle2 className="h-4 w-4" /> {pdfFileName} · dados preenchidos</>}
              {pdfStatus === "error"   && <><FileText className="h-4 w-4" /> Erro ao ler PDF — tente outro arquivo</>}
              {pdfStatus === "idle"    && <><FileText className="h-4 w-4" /> Importar PDF do exame</>}
            </button>
            {pdfStatus === "done" && (
              <p className="mt-1 text-[11px] text-muted-foreground">
                Confira os campos abaixo e corrija se necessário antes de salvar.
              </p>
            )}
          </div>

          <BioField label="Data do exame" type="date" value={form.date} onChange={field("date")} />

          <div>
            <p className="mb-3 text-[10px] uppercase tracking-wider text-muted-foreground">Dados principais *</p>
            <div className="grid grid-cols-2 gap-4">
              <BioField label="Peso total (kg)"      type="number" value={form.weight}   onChange={field("weight")}   />
              <BioField label="Massa muscular (kg)"  type="number" value={form.muscleKg} onChange={field("muscleKg")} />
              <BioField label="% Gordura"            type="number" value={form.fatPct}   onChange={field("fatPct")}   />
              <BioField label="Gordura (kg)"         type="number" value={form.fatKg}    onChange={field("fatKg")}    />
            </div>
          </div>

          <div>
            <p className="mb-3 text-[10px] uppercase tracking-wider text-muted-foreground">Dados opcionais</p>
            <div className="grid grid-cols-2 gap-4">
              <BioField label="% Água"          type="number" value={form.waterPct}    onChange={field("waterPct")}    />
              <BioField label="Gordura visceral" type="number" value={form.visceralFat} onChange={field("visceralFat")} />
              <BioField label="TMB (kcal)"      type="number" value={form.bmr}         onChange={field("bmr")}         />
              <BioField label="IMC"             type="number" value={form.bmi}         onChange={field("bmi")}         />
            </div>
          </div>

          <div>
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Observações / condições médicas
            </label>
            <textarea
              value={form.notes}
              onChange={field("notes")}
              placeholder="Ex: uso de ozempic, histórico de lesão, restrições..."
              rows={3}
              className="mt-1 w-full resize-none rounded-md border border-border bg-transparent p-2 text-sm outline-none focus:border-accent"
            />
          </div>
        </div>

        <div className="border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            onClick={handleSave}
            disabled={!canSave}
            className="w-full rounded-xl bg-accent py-3 text-sm font-medium uppercase tracking-wider text-accent-foreground disabled:opacity-30"
          >
            Salvar exame
          </button>
        </div>
      </div>
    </div>
  );
}

function BioField({
  label,
  type,
  value,
  onChange,
}: {
  label: string;
  type: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div>
      <label className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</label>
      <input
        type={type}
        step="0.1"
        value={value}
        onChange={onChange}
        className="mt-1 w-full border-b border-border bg-transparent py-1.5 text-sm outline-none focus:border-accent"
      />
    </div>
  );
}
