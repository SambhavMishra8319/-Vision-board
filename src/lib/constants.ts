import type { GoalStatus, Mood, Priority } from "@/types";

export const APP_NAME = "Vision Board";
export const TAGLINE = "Your vision, in motion.";

export const CATEGORIES = [
  { id: "career", label: "Career" },
  { id: "business", label: "Business" },
  { id: "finance", label: "Finance" },
  { id: "health", label: "Health" },
  { id: "growth", label: "Personal growth" },
  { id: "education", label: "Education" },
  { id: "relationships", label: "Relationships" },
  { id: "travel", label: "Travel" },
  { id: "home", label: "Home" },
  { id: "creativity", label: "Creativity" },
  { id: "lifestyle", label: "Lifestyle" },
  { id: "other", label: "Other" },
] as const;

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as [string, ...string[]];
export const categoryLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? "Other";

export const GOAL_STATUSES: Record<GoalStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
  paused: "Paused",
};

export const PRIORITIES: Record<Priority, string> = { low: "Low", medium: "Medium", high: "High" };

export const MOODS: Record<Mood, { label: string; emoji: string }> = {
  great: { label: "Great", emoji: "😄" },
  good: { label: "Good", emoji: "🙂" },
  okay: { label: "Okay", emoji: "😐" },
  low: { label: "Low", emoji: "😔" },
  rough: { label: "Rough", emoji: "😣" },
};

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export const ASPIRATIONS = [
  "Build a career I love",
  "Start my own business",
  "Become financially free",
  "Travel the world",
  "Get healthier and stronger",
  "Learn something new",
  "Create a home I love",
  "Make more time for people I love",
  "Do more creative work",
  "Feel calmer and more present",
] as const;

export const DEFAULT_NOTIFICATION_PREFS = { tasks: true, habits: true, goals: true };
export type NotificationPrefs = typeof DEFAULT_NOTIFICATION_PREFS;
export const PAGE_SIZE = 12;
