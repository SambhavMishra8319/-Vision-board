"use server";

import { refresh } from "next/cache";
import { runAction } from "@/lib/action";
import { todayIn } from "@/lib/dates";
import { DbError, unwrap, UserError } from "@/lib/errors";
import type { Db } from "@/lib/supabase/server";
import { idSchema } from "@/lib/validation";
import { habitActiveSchema, habitLogSchema, habitSchema, updateHabitSchema } from "./schema";

async function userToday(supabase: Db, userId: string) {
  const profile = unwrap(await supabase.from("profiles").select("timezone").eq("id", userId).single());
  return todayIn(profile.timezone);
}

export async function createHabit(input: unknown) {
  return runAction(habitSchema, input, async ({ supabase, userId }, values) => {
    const start_date = await userToday(supabase, userId);
    const habit = unwrap(await supabase.from("habits").insert({ ...values, start_date }).select("id").single());
    refresh();
    return habit;
  });
}

export async function updateHabit(input: unknown) {
  return runAction(updateHabitSchema, input, async ({ supabase }, { id, ...values }) => {
    unwrap(await supabase.from("habits").update(values).eq("id", id).select("id").single());
    refresh();
  });
}

export async function setHabitActive(input: unknown) {
  return runAction(habitActiveSchema, input, async ({ supabase }, { id, is_active }) => {
    unwrap(await supabase.from("habits").update({ is_active }).eq("id", id).select("id").single());
    refresh();
  });
}

export async function deleteHabit(input: unknown) {
  return runAction(idSchema, input, async ({ supabase }, { id }) => {
    unwrap(await supabase.from("habits").delete().eq("id", id).select("id").single());
    refresh();
  });
}

/** Idempotent: the unique (habit_id, log_date) key makes repeat clicks harmless. */
export async function setHabitLog(input: unknown) {
  return runAction(habitLogSchema, input, async ({ supabase, userId }, { habitId, date, done }) => {
    if (date > (await userToday(supabase, userId))) {
      throw new UserError("You can't complete a habit for a future day.");
    }
    const { error } = done
      ? await supabase
          .from("habit_logs")
          .upsert({ habit_id: habitId, log_date: date }, { onConflict: "habit_id,log_date", ignoreDuplicates: true })
      : await supabase.from("habit_logs").delete().eq("habit_id", habitId).eq("log_date", date);
    if (error) throw new DbError(error);
    refresh();
  });
}
