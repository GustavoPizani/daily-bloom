import { useState } from "react";
import { Plus, X, ChevronLeft } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { useStore, todayKey } from "@/lib/store";
import { HERO_NAMES } from "@/components/game/HeroAvatar";

/**
 * First-access setup for a brand-new account: hero, goals, morning routine, oaths (habits),
 * missions (to-dos) and the challenge. Shown once, after the forced password change.
 */

type ListKind = "morning" | "habits" | "todos";

const SUGGESTIONS: Record<ListKind, string[]> = {
  morning: [
    "Beber um copo d'água ao acordar",
    "Arrumar a cama",
    "Alongar por 5 minutos",
    "Oração ou gratidão",
    "Planejar o dia",
    "Ler 10 páginas",
  ],
  habits: [
    "Nada de refrigerante",
    "Nada de doce durante a semana",
    "Sem celular na cama",
    "Dormir antes da meia-noite",
    "Nada de fast food",
    "Nada de álcool",
  ],
  todos: [
    "30 min de leitura",
    "1h estudando algo novo",
    "Caminhar 20 minutos",
    "Guardar parte da renda",
    "Cuidar da pele",
    "Organizar a casa por 15 min",
  ],
};

const LIST_COPY: Record<ListKind, { title: string; lead: string; placeholder: string }> = {
  morning: {
    title: "Rotina da manhã",
    lead: "O que você quer fazer toda manhã? Cada item vira um check no app.",
    placeholder: "Ex.: Tomar café sem celular",
  },
  habits: {
    title: "Juramentos",
    lead: "Promessas que você mantém todo dia — coisas que você NÃO vai fazer ou vai sempre fazer.",
    placeholder: "Ex.: Nada de açúcar",
  },
  todos: {
    title: "Missões do dia",
    lead: "Tarefas que valem XP quando você cumpre no dia.",
    placeholder: "Ex.: 1h de inglês",
  },
};

const LENGTHS = [21, 30, 66, 90, 180];

function ListStep({ kind }: { kind: ListKind }) {
  const items = useStore((s) =>
    kind === "morning" ? s.morningChecklist : kind === "habits" ? s.habits : s.todos,
  );
  const addMorning = useStore((s) => s.addMorningItem);
  const addHabit = useStore((s) => s.addHabit);
  const addTodo = useStore((s) => s.addTodo);
  const removeMorning = useStore((s) => s.removeMorningItem);
  const removeHabit = useStore((s) => s.removeHabit);
  const removeTodo = useStore((s) => s.removeTodo);
  const [text, setText] = useState("");

  const add = (title: string) => {
    const t = title.trim();
    if (!t || items.some((i) => i.title.toLowerCase() === t.toLowerCase())) return;
    if (kind === "morning") addMorning(t);
    else if (kind === "habits") addHabit(t);
    else addTodo({ title: t });
    setText("");
  };
  const remove = (id: string) =>
    kind === "morning" ? removeMorning(id) : kind === "habits" ? removeHabit(id) : removeTodo(id);

  const copy = LIST_COPY[kind];
  const free = SUGGESTIONS[kind].filter((s) => !items.some((i) => i.title === s));

  return (
    <div>
      <h2 className="font-display text-2xl font-bold uppercase tracking-wide">{copy.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{copy.lead}</p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          add(text);
        }}
        className="mt-5 flex gap-2"
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={copy.placeholder}
          className="flex-1 rounded-lg border border-border bg-background/60 px-3 py-2.5 text-sm outline-none focus:border-accent"
        />
        <button type="submit" className="rounded-lg bg-accent px-3 text-accent-foreground" aria-label="Adicionar">
          <Plus className="h-4 w-4" />
        </button>
      </form>

      <ul className="mt-4 space-y-2">
        {items.map((i) => (
          <li key={i.id} className="card-game flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm">
            <span className="flex-1">{i.title}</span>
            <button onClick={() => remove(i.id)} aria-label="Remover" className="text-muted-foreground hover:text-destructive">
              <X className="h-4 w-4" />
            </button>
          </li>
        ))}
        {items.length === 0 && <li className="text-xs text-muted-foreground">Adicione pelo menos um.</li>}
      </ul>

      {free.length > 0 && (
        <>
          <p className="mt-6 text-[10px] uppercase tracking-wider text-muted-foreground">Sugestões</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {free.map((s) => (
              <button
                key={s}
                onClick={() => add(s)}
                className="rounded-full border border-border px-3 py-1.5 text-xs hover:border-accent hover:text-accent"
              >
                + {s}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

const inputCls =
  "w-full rounded-lg border border-border bg-background/60 px-3 py-2.5 text-sm outline-none focus:border-accent";

export function Onboarding() {
  const hero = useStore((s) => s.hero);
  const updateHero = useStore((s) => s.updateHero);
  const profile = useStore((s) => s.profile);
  const updateProfile = useStore((s) => s.updateProfile);
  const targets = useStore((s) => s.targets);
  const updateTargets = useStore((s) => s.updateTargets);
  const counts = useStore(
    useShallow((s) => ({
    morning: s.morningChecklist.length,
    habits: s.habits.length,
    todos: s.todos.length,
    })),
  );
  const setChallengeStartDate = useStore((s) => s.setChallengeStartDate);
  const setOnboarded = useStore((s) => s.setOnboarded);
  const [step, setStep] = useState(0);

  const steps = ["hero", "goals", "morning", "habits", "todos", "challenge"] as const;
  const current = steps[step];
  const canNext =
    current === "hero"
      ? hero.name.trim().length > 0 && !!hero.body
      : current === "morning" || current === "habits" || current === "todos"
        ? counts[current] > 0
        : true;

  const finish = () => {
    setChallengeStartDate(todayKey());
    setOnboarded(true);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-6 pb-8 pt-[max(2rem,env(safe-area-inset-top))]">
        <div className="mb-6 flex items-center gap-3">
          {step > 0 ? (
            <button onClick={() => setStep(step - 1)} aria-label="Voltar" className="-ml-2 rounded-full p-2 hover:bg-white/5">
              <ChevronLeft className="h-5 w-5" />
            </button>
          ) : (
            <span className="text-lg text-accent">△</span>
          )}
          <div className="flex flex-1 gap-1">
            {steps.map((s, i) => (
              <span key={s} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-accent" : "bg-border"}`} />
            ))}
          </div>
        </div>

        <div className="flex-1">
          {current === "hero" && (
            <div className="space-y-5">
              <div>
                <p className="font-display text-3xl font-bold uppercase italic tracking-[0.12em] text-accent">Reset</p>
                <h2 className="mt-2 font-display text-2xl font-bold uppercase tracking-wide">Crie sua heroína</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Tudo começa do zero: nível 1, sem histórico. Vamos montar a sua jornada em 6 passos.
                </p>
              </div>
              <Field label="Nome da personagem">
                <input
                  value={hero.name}
                  onChange={(e) => updateHero({ name: e.target.value })}
                  placeholder="Como quer ser chamada?"
                  className={inputCls}
                />
              </Field>
              <Field label="Personagem">
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["female", "Heroína", "feminino"],
                      ["male", "Herói", "masculino"],
                    ] as const
                  ).map(([body, label, sex]) => (
                    <button
                      key={body}
                      onClick={() => {
                        const isDefault = !hero.name.trim() || Object.values(HERO_NAMES).includes(hero.name);
                        updateHero(isDefault ? { body, name: HERO_NAMES[body] } : { body });
                        updateProfile({ sex });
                      }}
                      className={`overflow-hidden rounded-xl border-2 ${hero.body === body ? "border-accent" : "border-border"}`}
                    >
                      <img src={`/heroes/${body}-bronze.webp`} alt={label} className="h-40 w-full object-cover object-top" />
                      <p className="py-2 text-sm font-medium">{label}</p>
                    </button>
                  ))}
                </div>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Idade">
                  <input
                    type="number"
                    inputMode="numeric"
                    value={profile.age ?? ""}
                    onChange={(e) => updateProfile({ age: e.target.value ? Number(e.target.value) : undefined })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Peso (kg)">
                  <input
                    type="number"
                    inputMode="decimal"
                    value={profile.weight ?? ""}
                    onChange={(e) => updateProfile({ weight: e.target.value ? Number(e.target.value) : undefined })}
                    className={inputCls}
                  />
                </Field>
              </div>
            </div>
          )}

          {current === "goals" && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold uppercase tracking-wide">Metas</h2>
                <p className="mt-1 text-sm text-muted-foreground">Os alvos do dia a dia e onde você quer chegar.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Dormir até">
                  <input type="time" value={targets.sleepBy} onChange={(e) => updateTargets({ sleepBy: e.target.value })} className={inputCls} />
                </Field>
                <Field label="Acordar até">
                  <input type="time" value={targets.wakeBy} onChange={(e) => updateTargets({ wakeBy: e.target.value })} className={inputCls} />
                </Field>
                <Field label="Água por dia (L)">
                  <input
                    type="number"
                    step="0.5"
                    inputMode="decimal"
                    value={targets.waterLiters}
                    onChange={(e) => updateTargets({ waterLiters: Number(e.target.value) || 0 })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Treinos por semana">
                  <input
                    type="number"
                    inputMode="numeric"
                    value={targets.trainPerWeek}
                    onChange={(e) => updateTargets({ trainPerWeek: Number(e.target.value) || 0 })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Guardar da renda (%)">
                  <input
                    type="number"
                    inputMode="numeric"
                    value={targets.incomeSavePct}
                    onChange={(e) => updateTargets({ incomeSavePct: Number(e.target.value) || 0 })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Fast food a cada (dias)">
                  <input
                    type="number"
                    inputMode="numeric"
                    value={targets.fastFoodEveryNDays}
                    onChange={(e) => updateTargets({ fastFoodEveryNDays: Number(e.target.value) || 0 })}
                    className={inputCls}
                  />
                </Field>
              </div>
              <Field label="Em 6 meses quero…">
                <textarea rows={2} value={targets.goals6m} onChange={(e) => updateTargets({ goals6m: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Em 2 anos quero…">
                <textarea rows={2} value={targets.goals2y} onChange={(e) => updateTargets({ goals2y: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Em 5 anos quero…">
                <textarea rows={2} value={targets.goals5y} onChange={(e) => updateTargets({ goals5y: e.target.value })} className={inputCls} />
              </Field>
            </div>
          )}

          {(current === "morning" || current === "habits" || current === "todos") && <ListStep kind={current} />}

          {current === "challenge" && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold uppercase tracking-wide">Seu desafio</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Por quantos dias você vai manter a rotina, os juramentos e as missões? O desafio começa hoje.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {LENGTHS.map((n) => (
                  <button
                    key={n}
                    onClick={() => updateTargets({ challengeLength: n })}
                    className={`rounded-xl border-2 py-4 ${
                      (targets.challengeLength ?? 180) === n ? "border-accent text-accent" : "border-border"
                    }`}
                  >
                    <p className="font-display text-2xl font-bold">{n}</p>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">dias</p>
                  </button>
                ))}
              </div>
              <div className="card-game rounded-xl p-4 text-sm text-muted-foreground">
                {counts.morning} itens na rotina da manhã · {counts.habits} juramentos · {counts.todos} missões. Dá
                para mudar tudo depois em Ajustes.
              </div>
            </div>
          )}
        </div>

        <button
          disabled={!canNext}
          onClick={() => (step === steps.length - 1 ? finish() : setStep(step + 1))}
          className="glow-accent mt-8 w-full rounded-xl bg-accent py-3.5 font-display text-lg font-bold uppercase tracking-wider text-accent-foreground disabled:opacity-40 disabled:shadow-none"
        >
          {step === steps.length - 1 ? "Começar o desafio" : "Continuar"}
        </button>
      </div>
    </div>
  );
}
