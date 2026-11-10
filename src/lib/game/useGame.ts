import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { useStore } from "@/lib/store";
import { computeGame, type GameInput } from "./engine";
import { attrLevel, levelProgress, rankOf, type AttrId } from "./levels";

export function useGameInput(): GameInput {
  return useStore(
    useShallow((s) => ({
      todos: s.todos,
      todoHistory: s.todoHistory ?? {},
      habits: s.habits,
      morningChecklist: s.morningChecklist,
      morning: s.morning,
      meals: s.meals,
      water: s.water,
      fastFood: s.fastFood,
      workouts: s.workouts,
      weightLog: s.weightLog,
      medications: s.medications,
      medicationLog: s.medicationLog,
      weeklyPlan: s.weeklyPlan,
      income: s.income,
      targets: s.targets,
      calorieGoal: s.calorieGoal,
    })),
  );
}

export function useGame() {
  const input = useGameInput();
  return useMemo(() => {
    const game = computeGame(input);
    const progress = levelProgress(game.totalXp);
    const rank = rankOf(progress.level);
    const attrs = (Object.keys(game.attrXp) as AttrId[]).reduce(
      (acc, id) => ({ ...acc, [id]: attrLevel(game.attrXp[id]) }),
      {} as Record<AttrId, ReturnType<typeof attrLevel>>,
    );
    return { ...game, progress, rank, attrs, input };
  }, [input]);
}

export type Game = ReturnType<typeof useGame>;
