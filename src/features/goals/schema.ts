import { z } from "zod";
import { categorySchema, optionalDate, optionalId, prioritySchema } from "@/lib/validation";

const goalFields = z.object({
  title: z.string().trim().min(1, "Give your goal a title.").max(160, "Keep the title under 160 characters."),
  description: z.string().trim().max(4000),
  category: categorySchema,
  start_date: optionalDate,
  target_date: optionalDate,
  priority: prioritySchema,
  status: z.enum(["not_started", "in_progress", "completed", "paused"]),
  vision_board_id: optionalId,
});
const datesInOrder = (v: { start_date: string | null; target_date: string | null }) =>
  !v.start_date || !v.target_date || v.target_date >= v.start_date;
const dateIssue = { path: ["target_date"], message: "The target date must be after the start date." };

export const goalSchema = goalFields.refine(datesInOrder, dateIssue);
export const updateGoalSchema = goalFields.extend({ id: z.uuid() }).refine(datesInOrder, dateIssue);
export type GoalInput = z.input<typeof goalSchema>;
export type GoalOutput = z.output<typeof goalSchema>;

export const progressSchema = z.object({ id: z.uuid(), progress: z.number().int().min(0).max(100) });
export const autoProgressSchema = z.object({ id: z.uuid(), auto_progress: z.boolean() });

const milestoneFields = {
  title: z.string().trim().min(1, "Give the milestone a title.").max(160),
  description: z.string().trim().max(1000),
  due_date: optionalDate,
};
export const milestoneSchema = z.object(milestoneFields);
export type MilestoneInput = z.input<typeof milestoneSchema>;
export type MilestoneOutput = z.output<typeof milestoneSchema>;
export const createMilestoneSchema = z.object({ ...milestoneFields, goal_id: z.uuid() });
export const updateMilestoneSchema = z.object({ ...milestoneFields, id: z.uuid() });
export const toggleMilestoneSchema = z.object({ id: z.uuid(), is_completed: z.boolean() });

/** A goal together with its milestones, e.g. accepted from the assistant. */
export const goalPlanSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(4000),
  category: categorySchema,
  milestones: z.array(z.string().trim().min(1).max(160)).max(12),
});
