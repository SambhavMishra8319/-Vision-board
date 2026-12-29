import type { Database } from "./database";

type Tables = Database["public"]["Tables"];
type Row<T extends keyof Tables> = Tables[T]["Row"];

export type Profile = Row<"profiles">;
export type BoardRow = Row<"vision_boards">;
export type Goal = Row<"goals">;
export type Milestone = Row<"milestones">;
export type Habit = Row<"habits">;
export type HabitLog = Row<"habit_logs">;
export type Task = Row<"tasks">;
export type JournalEntry = Row<"journal_entries">;
export type Subscription = Row<"subscriptions">;

export type GoalStatus = Database["public"]["Enums"]["goal_status"];
export type Priority = Database["public"]["Enums"]["priority_level"];
export type Mood = Database["public"]["Enums"]["mood_kind"];

export type GoalWithMilestones = Goal & { milestones: Milestone[] };
export type TaskWithGoal = Task & { goals: { id: string; title: string } | null };
export type Option = { id: string; title: string };

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };
