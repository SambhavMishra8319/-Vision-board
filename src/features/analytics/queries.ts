import "server-only";
import { listHabits } from "@/features/habits/queries";
import { addDays, addMonths, startOfMonth, todayIn } from "@/lib/dates";
import { categoryLabel } from "@/lib/constants";
import { fetchAll } from "@/lib/pages";
import type { Db } from "@/lib/supabase/server";
import { goalsByCategory, goalSummary, habitRate, habitRatePerWeek, monthlyProgress, tasksPerWeek } from "./stats";

export async function getAnalytics(supabase: Db, timezone: string) {
  const today = todayIn(timezone);
  // One day of slack covers timezones ahead of UTC.
  const since = addDays(addMonths(startOfMonth(today), -5), -1);
  const [goals, habits, tasks] = await Promise.all([
    fetchAll((from, to) =>
      supabase
        .from("goals")
        .select("id, title, status, progress, category, completed_at")
        .order("completed_at", { ascending: false, nullsFirst: false })
        .order("id")
        .range(from, to),
    ),
    listHabits(supabase, today),
    fetchAll((from, to) =>
      supabase.from("tasks").select("completed_at").gte("completed_at", since).order("completed_at").order("id").range(from, to),
    ),
  ]);
  const completedTasks = tasks.map((t) => t.completed_at!);
  const active = habits.filter((h) => h.is_active);
  return {
    timezone,
    hasData: goals.length > 0 || habits.length > 0 || completedTasks.length > 0,
    summary: goalSummary(goals),
    consistency: habitRate(active, addDays(today, -29), today, today),
    weeklyTasks: tasksPerWeek(completedTasks, timezone, today),
    weeklyHabits: habitRatePerWeek(active, today),
    categories: goalsByCategory(goals, categoryLabel),
    months: monthlyProgress({ goals, completedTasks, logs: habits.flatMap((h) => h.logs) }, timezone, today),
    completedGoals: goals.filter((g) => g.status === "completed").slice(0, 10),
  };
}
