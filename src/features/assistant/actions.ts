"use server";

import { z } from "zod";
import { habitRate } from "@/features/analytics/stats";
import { listHabits } from "@/features/habits/queries";
import { runAction } from "@/lib/action";
import { AiError, type AiRequest, getAiProvider } from "@/lib/ai/provider";
import { addDays, todayIn } from "@/lib/dates";
import { DbError, unwrap, UserError } from "@/lib/errors";
import type { Db } from "@/lib/supabase/server";
import { idSchema } from "@/lib/validation";
import {
  goalsPrompt,
  goalsReply,
  milestonesPrompt,
  milestonesReply,
  reflectionPrompt,
  reflectionReply,
  stepsPrompt,
  stepsReply,
  SYSTEM_PROMPT,
} from "./prompts";

const MAX_PER_MINUTE = 6;
const recent = new Map<string, number[]>();

/** Best-effort limit per server instance, to protect the operator's AI quota. */
function checkRate(userId: string) {
  const now = Date.now();
  const calls = (recent.get(userId) ?? []).filter((t) => now - t < 60_000);
  if (calls.length >= MAX_PER_MINUTE) throw new UserError("That's a lot of requests. Wait a minute and try again.");
  if (recent.size > 5000) recent.clear();
  recent.set(userId, [...calls, now]);
}

async function ask<T>(userId: string, request: Omit<AiRequest<T>, "system">): Promise<T> {
  const provider = getAiProvider();
  if (!provider) throw new UserError("The assistant isn't connected on this site.");
  checkRate(userId);
  try {
    return await provider.generate({ ...request, system: SYSTEM_PROMPT });
  } catch (error) {
    if (error instanceof AiError) throw new UserError(error.message);
    throw error;
  }
}

const clean = (items: string[], max: number, length = 160) =>
  items.map((s) => s.trim().slice(0, length)).filter(Boolean).slice(0, max);

export async function suggestGoals(input: unknown) {
  const schema = z.object({
    aspiration: z.string().trim().min(5, "Describe your aspiration in a few words.").max(1000),
  });
  return runAction(schema, input, async ({ userId }, { aspiration }) => {
    const { goals } = await ask(userId, { prompt: goalsPrompt(aspiration), schema: goalsReply });
    return goals.slice(0, 4).map((g) => ({
      ...g,
      title: g.title.trim().slice(0, 160) || "Untitled goal",
      description: g.description.trim().slice(0, 1000),
      milestones: clean(g.milestones, 8),
    }));
  });
}

async function goalContext(supabase: Db, id: string) {
  const goal = unwrap(
    await supabase.from("goals").select("title, description, milestones(title, is_completed)").eq("id", id).single(),
  );
  return { ...goal, milestones: goal.milestones.map((m) => ({ title: m.title, done: m.is_completed })) };
}

export async function suggestMilestones(input: unknown) {
  return runAction(idSchema, input, async ({ supabase, userId }, { id }) => {
    const prompt = milestonesPrompt(await goalContext(supabase, id));
    return clean((await ask(userId, { prompt, schema: milestonesReply })).milestones, 8);
  });
}

export async function suggestSteps(input: unknown) {
  return runAction(idSchema, input, async ({ supabase, userId }, { id }) => {
    const prompt = stepsPrompt(await goalContext(supabase, id));
    return clean((await ask(userId, { prompt, schema: stepsReply })).steps, 6, 200);
  });
}

export async function weeklyReflection() {
  return runAction(z.object({}), {}, async ({ supabase, userId }) => {
    const { timezone } = unwrap(await supabase.from("profiles").select("timezone").eq("id", userId).single());
    const today = todayIn(timezone);
    const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
    const [tasks, completed, active, habits] = await Promise.all([
      supabase.from("tasks").select("id", { count: "exact", head: true }).gte("completed_at", since),
      supabase.from("goals").select("title").gte("completed_at", since).limit(10).then(unwrap),
      supabase.from("goals").select("title, progress").eq("status", "in_progress").limit(10).then(unwrap),
      listHabits(supabase, today),
    ]);
    if (tasks.error) throw new DbError(tasks.error);
    const prompt = reflectionPrompt({
      tasksCompleted: tasks.count ?? 0,
      habitConsistency: habitRate(habits.filter((h) => h.is_active), addDays(today, -6), today, today),
      goalsCompleted: completed.map((g) => g.title),
      activeGoals: active,
    });
    const reply = await ask(userId, { prompt, schema: reflectionReply });
    return { summary: reply.summary.trim(), wins: clean(reply.wins, 3, 300), suggestion: reply.suggestion.trim() };
  });
}
