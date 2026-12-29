import "server-only";
import { goalSummary, tasksThisWeek } from "@/features/analytics/stats";
import { listBoards } from "@/features/boards/queries";
import { addDays, dateInTimezone, startOfWeek, todayIn, weekdayOf } from "@/lib/dates";
import { unwrap } from "@/lib/errors";
import { fetchAll } from "@/lib/pages";
import type { Db } from "@/lib/supabase/server";
import type { Profile } from "@/types";

export type Activity = { id: string; kind: "board" | "goal" | "task" | "habit" | "journal"; text: string; href: string; at: string };

export async function getDashboard(supabase: Db, profile: Profile) {
  const today = todayIn(profile.timezone);
  const weekStart = addDays(startOfWeek(today), -1);

  const [boards, goals, tasks, habits, weekTasks, activity] = await Promise.all([
    listBoards(supabase, { pageSize: 3 }),
    fetchAll((from, to) =>
      supabase.from("goals").select("status, progress, category, completed_at").order("id").range(from, to),
    ),
    supabase
      .from("tasks")
      .select("*, goals(id, title)")
      .or(`completed_at.is.null,completed_at.gte.${addDays(today, -1)}`)
      .lte("due_date", today)
      .order("completed_at", { ascending: true, nullsFirst: true })
      .order("due_date")
      .order("priority", { ascending: false })
      .limit(8)
      .then(unwrap),
    supabase
      .from("habits")
      .select("id, name, color, habit_logs(id)")
      .eq("is_active", true)
      .contains("schedule", [weekdayOf(today)])
      .eq("habit_logs.log_date", today)
      .order("created_at")
      .then(unwrap),
    fetchAll((from, to) =>
      supabase.from("tasks").select("completed_at").gte("completed_at", weekStart).order("completed_at").order("id").range(from, to),
    ),
    getActivity(supabase),
  ]);

  return {
    today,
    boards,
    goals: goalSummary(goals),
    tasks: tasks.filter((t) => !t.completed_at || dateInTimezone(t.completed_at, profile.timezone) === today),
    habits: habits.map(({ habit_logs, ...h }) => ({ ...h, done: habit_logs.length > 0 })),
    week: tasksThisWeek(weekTasks.map((t) => t.completed_at!), profile.timezone, today),
    activity,
  };
}

/** Latest events across modules, derived from the records themselves. */
async function getActivity(supabase: Db): Promise<Activity[]> {
  const LIMIT = 6;
  const [boards, goals, done, tasks, logs, journal] = await Promise.all([
    supabase.from("vision_boards").select("id, title, updated_at").order("updated_at", { ascending: false }).limit(LIMIT).then(unwrap),
    supabase.from("goals").select("id, title, created_at").order("created_at", { ascending: false }).limit(LIMIT).then(unwrap),
    supabase.from("goals").select("id, title, completed_at").not("completed_at", "is", null).order("completed_at", { ascending: false }).limit(LIMIT).then(unwrap),
    supabase.from("tasks").select("id, title, completed_at").not("completed_at", "is", null).order("completed_at", { ascending: false }).limit(LIMIT).then(unwrap),
    supabase.from("habit_logs").select("id, created_at, habits(name)").order("created_at", { ascending: false }).limit(LIMIT).then(unwrap),
    supabase.from("journal_entries").select("id, created_at").order("created_at", { ascending: false }).limit(LIMIT).then(unwrap),
  ]);
  const items: Activity[] = [
    ...boards.map((b) => ({ id: `b${b.id}`, kind: "board" as const, text: `Edited “${b.title}”`, href: `/boards/${b.id}`, at: b.updated_at })),
    ...goals.map((g) => ({ id: `g${g.id}`, kind: "goal" as const, text: `Set the goal “${g.title}”`, href: `/goals/${g.id}`, at: g.created_at })),
    ...done.map((g) => ({ id: `d${g.id}`, kind: "goal" as const, text: `Achieved “${g.title}”`, href: `/goals/${g.id}`, at: g.completed_at! })),
    ...tasks.map((t) => ({ id: `t${t.id}`, kind: "task" as const, text: `Finished “${t.title}”`, href: "/tasks?view=completed", at: t.completed_at! })),
    ...logs.map((l) => ({ id: `h${l.id}`, kind: "habit" as const, text: `Checked in: ${l.habits?.name ?? "habit"}`, href: "/habits", at: l.created_at })),
    ...journal.map((j) => ({ id: `j${j.id}`, kind: "journal" as const, text: "Wrote in your journal", href: "/journal", at: j.created_at })),
  ];
  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, LIMIT);
}
