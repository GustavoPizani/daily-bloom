import { createFileRoute } from "@tanstack/react-router";
import { Check, Plus, X } from "lucide-react";
import { useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { AppShell, Card, Section } from "@/components/AppShell";
import { useStore, todayKey } from "@/lib/store";

export const Route = createFileRoute("/morning")({
  head: () => ({ meta: [{ title: "Rotina matinal — Nordic" }] }),
  component: MorningPage,
});

function MorningPage() {
  const date = todayKey();
  const log = useStore((s) => s.morning[date]);
  const checklist = useStore(useShallow((s) => s.morningChecklist.filter((m) => !m.paused)));
  const targets = useStore((s) => s.targets);
  const setTime = useStore((s) => s.setMorningTime);
  const toggle = useStore((s) => s.toggleMorning);
  const add = useStore((s) => s.addMorningItem);
  const remove = useStore((s) => s.removeMorningItem);
  const [item, setItem] = useState("");

  return (
    <AppShell title="Rotina matinal">
      <Section title="Sono">
        <Card>
          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Dormi às
              </span>
              <input
                type="time"
                value={log?.sleep ?? ""}
                onChange={(e) => setTime(date, "sleep", e.target.value)}
                className="mt-1 w-full border-b border-border bg-transparent py-1 text-base outline-none focus:border-accent"
              />
              <span className="mt-1 block text-[10px] uppercase tracking-wider text-muted-foreground">
                Meta ≤ {targets.sleepBy}
              </span>
            </label>
            <label className="block">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Acordei às
              </span>
              <input
                type="time"
                value={log?.wake ?? ""}
                onChange={(e) => setTime(date, "wake", e.target.value)}
                className="mt-1 w-full border-b border-border bg-transparent py-1 text-base outline-none focus:border-accent"
              />
              <span className="mt-1 block text-[10px] uppercase tracking-wider text-muted-foreground">
                Meta &lt; {targets.wakeBy}
              </span>
            </label>
          </div>
        </Card>
      </Section>

      <Section title="Checklist da manhã">
        {checklist.map((m) => {
          const done = log?.checks[m.id];
          return (
            <Card key={m.id} className="flex items-center gap-3">
              <button
                onClick={() => toggle(m.id, date)}
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border ${
                  done ? "border-accent bg-accent" : "border-border"
                }`}
              >
                {done && <Check className="h-3.5 w-3.5 text-accent-foreground" strokeWidth={2.5} />}
              </button>
              <p className={`flex-1 text-sm ${done ? "text-muted-foreground line-through" : ""}`}>
                {m.title}
              </p>
              <button
                onClick={() => remove(m.id)}
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="h-4 w-4" />
              </button>
            </Card>
          );
        })}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!item.trim()) return;
            add(item.trim());
            setItem("");
          }}
          className="flex items-center gap-2 rounded-xl border border-dashed border-border/70 px-4 py-3"
        >
          <Plus className="h-4 w-4 text-muted-foreground" />
          <input
            value={item}
            onChange={(e) => setItem(e.target.value)}
            placeholder="Adicionar item"
            className="flex-1 bg-transparent text-sm outline-none"
          />
        </form>
      </Section>
    </AppShell>
  );
}