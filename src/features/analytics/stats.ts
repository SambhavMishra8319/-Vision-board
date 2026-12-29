import {
  addDays,
  addMonths,
  type DateString,
  dateInTimezone,
  dateRange,
  formatDate,
  startOfMonth,
  startOfWeek,
} from "@/lib/dates";
import { completionRate } from "@/features/habits/stats";
import type { GoalStatus } from "@/types";

type GoalLike = { status: GoalStatus; progress: number; category: string; completed_at: string | null };
type HabitLike = { schedule: number[]; start_date: DateString; logs: DateString[] };
export type Point = { label: string; value: number | null };

export function goalSummary(goals: GoalLike[]) {
  const count = (s: GoalStatus) => goals.filter((g) => g.status === s).length;
  const total = goals.length;
  return {
    total,
    active: count("in_progress"),
    completed: count("completed"),
    overall: total ? Math.round(goals.reduce((sum, g) => sum + g.progress, 0) / total) : null,
  };
}

export function goalsByCategory(goals: GoalLike[], label: (id: string) => string) {
  const counts = new Map<string, number>();
  for (const g of goals) counts.set(g.category, (counts.get(g.category) ?? 0) + 1);
  return [...counts]
    .map(([id, value]) => ({ label: label(id), value }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
}

/** Tasks completed on each day of the current Monday-to-Sunday week. */
export function tasksThisWeek(completedAt: string[], timezone: string, today: DateString): Point[] {
  const monday = startOfWeek(today);
  const days = completedAt.map((t) => dateInTimezone(t, timezone));
  return dateRange(monday, addDays(monday, 6)).map((day) => ({
    label: formatDate(day, { weekday: "short" }),
    value: days.filter((d) => d === day).length,
  }));
}

export function tasksPerWeek(completedAt: string[], timezone: string, today: DateString, weeks = 8): Point[] {
  const starts = completedAt.map((t) => startOfWeek(dateInTimezone(t, timezone)));
  return recentWeeks(today, weeks).map((week) => ({
    label: formatDate(week, { month: "short", day: "numeric" }),
    value: starts.filter((s) => s === week).length,
  }));
}

const recentWeeks = (today: DateString, weeks: number) =>
  Array.from({ length: weeks }, (_, i) => addDays(startOfWeek(today), -7 * (weeks - 1 - i)));

/** Share of scheduled check-ins completed in a period, across habits. */
export function habitRate(habits: HabitLike[], from: DateString, to: DateString, today: DateString) {
  let due = 0;
  let completed = 0;
  for (const { schedule, start_date, logs } of habits) {
    const first = logs.reduce((min, d) => (d < min ? d : min), start_date);
    const rate = completionRate({ schedule, done: new Set(logs), from: first > from ? first : from, to, today });
    due += rate.due;
    completed += rate.completed;
  }
  return due ? Math.round((100 * completed) / due) : null;
}

export function habitRatePerWeek(habits: HabitLike[], today: DateString, weeks = 8): Point[] {
  return recentWeeks(today, weeks).map((week) => ({
    label: formatDate(week, { month: "short", day: "numeric" }),
    value: habitRate(habits, week, addDays(week, 6), today),
  }));
}

export function monthlyProgress(
  data: { goals: GoalLike[]; completedTasks: string[]; logs: DateString[] },
  timezone: string,
  today: DateString,
  months = 6,
) {
  const month = (d: DateString) => d.slice(0, 7);
  const goalMonths = data.goals.flatMap((g) => (g.completed_at ? [month(dateInTimezone(g.completed_at, timezone))] : []));
  const taskMonths = data.completedTasks.map((t) => month(dateInTimezone(t, timezone)));
  const logMonths = data.logs.map(month);
  return Array.from({ length: months }, (_, i) => {
    const start = addMonths(startOfMonth(today), -(months - 1 - i));
    const key = month(start);
    return {
      key,
      label: formatDate(start, { month: "long", year: "numeric" }),
      goals: goalMonths.filter((m) => m === key).length,
      tasks: taskMonths.filter((m) => m === key).length,
      habits: logMonths.filter((m) => m === key).length,
    };
  });
}
