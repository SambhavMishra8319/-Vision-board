import "server-only";
import type { DateString } from "@/lib/dates";
import { DbError } from "@/lib/errors";
import { pageCount, pageRange } from "@/lib/pages";
import { likePattern } from "@/lib/search-params";
import type { Db } from "@/lib/supabase/server";
import type { Priority } from "@/types";
import type { TaskView } from "./schema";

const TASKS_PER_PAGE = 25;

export async function listTasks(
  supabase: Db,
  options: {
    view: TaskView;
    today: DateString;
    q?: string;
    priority?: Priority;
    goalId?: string;
    page?: number;
    pageSize?: number;
  },
) {
  const { view, today, page = 1, pageSize = TASKS_PER_PAGE } = options;
  let query = supabase.from("tasks").select("*, goals(id, title)", { count: "exact" });
  if (view === "completed") query = query.not("completed_at", "is", null);
  else query = query.is("completed_at", null);
  if (view === "today") query = query.eq("due_date", today);
  if (view === "upcoming") query = query.gt("due_date", today);
  if (view === "overdue") query = query.lt("due_date", today);
  if (options.q) query = query.ilike("title", likePattern(options.q));
  if (options.priority) query = query.eq("priority", options.priority);
  if (options.goalId) query = query.eq("goal_id", options.goalId);
  query =
    view === "completed"
      ? query.order("completed_at", { ascending: false })
      : query.order("due_date", { ascending: true, nullsFirst: false }).order("priority", { ascending: false });
  const { data, error, count } = await query.order("id").range(...pageRange(page, pageSize));
  if (error && error.code !== "PGRST103") throw new DbError(error);
  return { tasks: data ?? [], count: count ?? 0, pageCount: pageCount(count, pageSize) };
}
