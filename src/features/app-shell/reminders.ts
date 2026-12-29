import "server-only";
import { weekdayOf, todayIn, addDays } from "@/lib/dates";
import { DEFAULT_NOTIFICATION_PREFS, type NotificationPrefs } from "@/lib/constants";
import { unwrap } from "@/lib/errors";
import type { Db } from "@/lib/supabase/server";
import type { Profile } from "@/types";

export type Reminder = { id: string; href: string; title: string; detail: string };

export function parsePrefs(value: Profile["notification_prefs"]): NotificationPrefs {
  const raw = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return {
    tasks: raw.tasks !== false && DEFAULT_NOTIFICATION_PREFS.tasks,
    habits: raw.habits !== false && DEFAULT_NOTIFICATION_PREFS.habits,
    goals: raw.goals !== false && DEFAULT_NOTIFICATION_PREFS.goals,
  };
}

/** In-app reminders, computed from live data and filtered by preference. */
export async function getReminders(supabase: Db, profile: Profile): Promise<Reminder[]> {
  const prefs = parsePrefs(profile.notification_prefs);
  const today = todayIn(profile.timezone);
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

  const [tasks, habits, goals] = await Promise.all([
    prefs.tasks
      ? supabase.from("tasks").select("due_date").is("completed_at", null).lte("due_date", today).then(unwrap)
      : [],
    prefs.habits
      ? supabase
          .from("habits")
          .select("id, habit_logs(id)")
          .eq("is_active", true)
          .contains("schedule", [weekdayOf(today)])
          .eq("habit_logs.log_date", today)
          .then(unwrap)
      : [],
    prefs.goals
      ? supabase
          .from("goals")
          .select("id, title, target_date")
          .in("status", ["not_started", "in_progress"])
          .lte("target_date", addDays(today, 7))
          .order("target_date")
          .limit(5)
          .then(unwrap)
      : [],
  ]);

  const reminders: Reminder[] = [];
  const overdue = tasks.filter((t) => t.due_date! < today).length;
  const dueToday = tasks.length - overdue;
  if (overdue) {
    reminders.push({ id: "overdue", href: "/tasks?view=overdue", title: `${plural(overdue, "task")} overdue`, detail: "Finish or reschedule" });
  }
  if (dueToday) {
    reminders.push({ id: "today", href: "/tasks?view=today", title: `${plural(dueToday, "task")} due today`, detail: "See today's list" });
  }
  const openHabits = habits.filter((h) => h.habit_logs.length === 0).length;
  if (openHabits) {
    reminders.push({ id: "habits", href: "/habits", title: `${plural(openHabits, "habit")} left today`, detail: "Keep your streak going" });
  }
  for (const goal of goals) {
    reminders.push({
      id: goal.id,
      href: `/goals/${goal.id}`,
      title: goal.title,
      detail: goal.target_date! < today ? "Past its target date" : "Target date is within a week",
    });
  }
  return reminders;
}
