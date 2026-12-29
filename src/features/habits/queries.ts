import "server-only";
import { type DateString } from "@/lib/dates";
import { unwrap } from "@/lib/errors";
import { fetchAll } from "@/lib/pages";
import type { Db } from "@/lib/supabase/server";
import type { Habit } from "@/types";
import { habitStats, type HabitStats } from "./stats";

export type HabitWithStats = Habit & { logs: DateString[]; stats: HabitStats };

export async function listHabits(supabase: Db, today: DateString): Promise<HabitWithStats[]> {
  const [habits, logs] = await Promise.all([
    supabase.from("habits").select("*").order("is_active", { ascending: false }).order("created_at").then(unwrap),
    fetchAll((from, to) =>
      supabase.from("habit_logs").select("habit_id, log_date").order("log_date").order("id").range(from, to),
    ),
  ]);
  const byHabit = Map.groupBy(logs, (l) => l.habit_id);
  return habits.map((habit) => {
    const dates = (byHabit.get(habit.id) ?? []).map((l) => l.log_date);
    return {
      ...habit,
      logs: dates,
      stats: habitStats({ schedule: habit.schedule, logs: dates, today, startDate: habit.start_date }),
    };
  });
}
