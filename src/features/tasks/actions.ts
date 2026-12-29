"use server";

import { refresh } from "next/cache";
import { runAction } from "@/lib/action";
import { unwrap } from "@/lib/errors";
import { idSchema } from "@/lib/validation";
import { completeTaskSchema, taskSchema, updateTaskSchema } from "./schema";

export async function createTask(input: unknown) {
  return runAction(taskSchema, input, async ({ supabase }, values) => {
    const task = unwrap(await supabase.from("tasks").insert(values).select("id").single());
    refresh();
    return task;
  });
}

export async function updateTask(input: unknown) {
  return runAction(updateTaskSchema, input, async ({ supabase }, { id, ...values }) => {
    unwrap(await supabase.from("tasks").update(values).eq("id", id).select("id").single());
    refresh();
  });
}

export async function completeTask(input: unknown) {
  return runAction(completeTaskSchema, input, async ({ supabase }, { id, done }) => {
    const completed_at = done ? new Date().toISOString() : null;
    unwrap(await supabase.from("tasks").update({ completed_at }).eq("id", id).select("id").single());
    refresh();
  });
}

export async function deleteTask(input: unknown) {
  return runAction(idSchema, input, async ({ supabase }, { id }) => {
    unwrap(await supabase.from("tasks").delete().eq("id", id).select("id").single());
    refresh();
  });
}
