import "server-only";
import { PAGE_SIZE } from "@/lib/constants";
import { DbError, unwrap } from "@/lib/errors";
import { pageCount, pageRange } from "@/lib/pages";
import { likePattern } from "@/lib/search-params";
import type { Db } from "@/lib/supabase/server";
import type { GoalStatus, Option, Priority } from "@/types";

export async function listGoals(
  supabase: Db,
  options: {
    q?: string;
    status?: GoalStatus;
    category?: string;
    priority?: Priority;
    sort?: string;
    page: number;
  },
) {
  let query = supabase.from("goals").select("*, milestones(is_completed)", { count: "exact" });
  if (options.q) query = query.ilike("title", likePattern(options.q));
  if (options.status) query = query.eq("status", options.status);
  if (options.category) query = query.eq("category", options.category);
  if (options.priority) query = query.eq("priority", options.priority);
  query =
    options.sort === "newest"
      ? query.order("created_at", { ascending: false })
      : options.sort === "progress"
        ? query.order("progress", { ascending: false })
        : query.order("target_date", { ascending: true, nullsFirst: false });
  const { data, error, count } = await query.order("id").range(...pageRange(options.page, PAGE_SIZE));
  if (error && error.code !== "PGRST103") throw new DbError(error);
  return { goals: data ?? [], count: count ?? 0, pageCount: pageCount(count, PAGE_SIZE) };
}
export type GoalListItem = Awaited<ReturnType<typeof listGoals>>["goals"][number];

export async function getGoal(supabase: Db, id: string) {
  const { data, error } = await supabase
    .from("goals")
    .select("*, milestones(*), vision_boards(id, title), tasks(id, title, due_date, completed_at)")
    .eq("id", id)
    .order("due_date", { referencedTable: "milestones", ascending: true, nullsFirst: false })
    .order("created_at", { referencedTable: "milestones" })
    .order("completed_at", { referencedTable: "tasks", ascending: true, nullsFirst: true })
    .limit(50, { referencedTable: "tasks" })
    .maybeSingle();
  if (error) throw new DbError(error);
  return data;
}
export type GoalDetail = NonNullable<Awaited<ReturnType<typeof getGoal>>>;

export async function goalOptions(supabase: Db): Promise<Option[]> {
  return unwrap(await supabase.from("goals").select("id, title").order("created_at", { ascending: false }).limit(200));
}
