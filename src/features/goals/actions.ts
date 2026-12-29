"use server";

import { refresh } from "next/cache";
import { runAction } from "@/lib/action";
import { unwrap } from "@/lib/errors";
import { idSchema } from "@/lib/validation";
import {
  autoProgressSchema,
  createMilestoneSchema,
  goalPlanSchema,
  goalSchema,
  progressSchema,
  toggleMilestoneSchema,
  updateGoalSchema,
  updateMilestoneSchema,
} from "./schema";

/* Status, progress and completed_at are kept consistent by database triggers. */

export async function createGoal(input: unknown) {
  return runAction(goalSchema, input, async ({ supabase }, values) => {
    const goal = unwrap(await supabase.from("goals").insert(values).select("id").single());
    refresh();
    return goal;
  });
}

export async function createGoalPlan(input: unknown) {
  return runAction(goalPlanSchema, input, async ({ supabase }, { milestones, ...values }) => {
    const goal = unwrap(await supabase.from("goals").insert(values).select("id").single());
    if (milestones.length) {
      const { error } = await supabase
        .from("milestones")
        .insert(milestones.map((title) => ({ title, goal_id: goal.id })));
      if (error) {
        await supabase.from("goals").delete().eq("id", goal.id);
        throw new Error(`Creating milestones failed: ${error.code}`);
      }
    }
    return goal;
  });
}

export async function updateGoal(input: unknown) {
  return runAction(updateGoalSchema, input, async ({ supabase }, { id, ...values }) => {
    unwrap(await supabase.from("goals").update(values).eq("id", id).select("id").single());
    refresh();
  });
}

export async function deleteGoal(input: unknown) {
  return runAction(idSchema, input, async ({ supabase }, { id }) => {
    unwrap(await supabase.from("goals").delete().eq("id", id).select("id").single());
    refresh();
  });
}

/** Setting progress by hand switches the goal to manual tracking. */
export async function setGoalProgress(input: unknown) {
  return runAction(progressSchema, input, async ({ supabase }, { id, progress }) => {
    unwrap(
      await supabase.from("goals").update({ progress, auto_progress: false }).eq("id", id).select("id").single(),
    );
    refresh();
  });
}

export async function setAutoProgress(input: unknown) {
  return runAction(autoProgressSchema, input, async ({ supabase }, { id, auto_progress }) => {
    unwrap(await supabase.from("goals").update({ auto_progress }).eq("id", id).select("id").single());
    refresh();
  });
}

export async function createMilestone(input: unknown) {
  return runAction(createMilestoneSchema, input, async ({ supabase }, values) => {
    unwrap(await supabase.from("milestones").insert(values).select("id").single());
    refresh();
  });
}

export async function updateMilestone(input: unknown) {
  return runAction(updateMilestoneSchema, input, async ({ supabase }, { id, ...values }) => {
    unwrap(await supabase.from("milestones").update(values).eq("id", id).select("id").single());
    refresh();
  });
}

export async function toggleMilestone(input: unknown) {
  return runAction(toggleMilestoneSchema, input, async ({ supabase }, { id, is_completed }) => {
    unwrap(await supabase.from("milestones").update({ is_completed }).eq("id", id).select("id").single());
    refresh();
  });
}

export async function deleteMilestone(input: unknown) {
  return runAction(idSchema, input, async ({ supabase }, { id }) => {
    unwrap(await supabase.from("milestones").delete().eq("id", id).select("id").single());
    refresh();
  });
}
