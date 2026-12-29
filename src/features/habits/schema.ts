import { z } from "zod";
import { dateSchema } from "@/lib/validation";

export const HABIT_COLORS = {
  sand: "#b59a6c",
  sage: "#7d9a78",
  clay: "#c0714f",
  sky: "#6a93ad",
  plum: "#96708f",
} as const;
export type HabitColor = keyof typeof HABIT_COLORS;

export const habitSchema = z.object({
  name: z.string().trim().min(1, "Name your habit.").max(80),
  description: z.string().trim().max(500),
  color: z.enum(Object.keys(HABIT_COLORS) as [HabitColor, ...HabitColor[]]),
  schedule: z
    .array(z.number().int().min(0).max(6))
    .min(1, "Pick at least one day.")
    .max(7)
    .transform((days) => [...new Set(days)].sort()),
});
export type HabitInput = z.infer<typeof habitSchema>;
export const updateHabitSchema = habitSchema.extend({ id: z.uuid() });
export const habitActiveSchema = z.object({ id: z.uuid(), is_active: z.boolean() });
export const habitLogSchema = z.object({ habitId: z.uuid(), date: dateSchema, done: z.boolean() });

export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
export const HABIT_IDEAS = ["Reading", "Studying", "Coding practice", "Journaling", "Meditation", "Exercise"];
