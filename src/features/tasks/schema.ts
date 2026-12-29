import { z } from "zod";
import { optionalDate, optionalId, prioritySchema } from "@/lib/validation";

export const taskSchema = z.object({
  title: z.string().trim().min(1, "What needs doing?").max(200),
  description: z.string().trim().max(2000),
  due_date: optionalDate,
  priority: prioritySchema,
  goal_id: optionalId,
});
export type TaskInput = z.input<typeof taskSchema>;
export type TaskOutput = z.output<typeof taskSchema>;
export const updateTaskSchema = taskSchema.extend({ id: z.uuid() });
export const completeTaskSchema = z.object({ id: z.uuid(), done: z.boolean() });

export const TASK_VIEWS = ["open", "today", "upcoming", "overdue", "completed"] as const;
export type TaskView = (typeof TASK_VIEWS)[number];
