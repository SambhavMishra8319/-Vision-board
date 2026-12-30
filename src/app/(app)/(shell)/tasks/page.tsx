import { cn } from "cn";
import { ListTodo, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SearchFilter, SelectFilter } from "@/components/shared/filters";
import { EmptyState, PageHeader } from "@/components/shared/page";
import { Pagination } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import { goalOptions } from "@/features/goals/queries";
import { listTasks } from "@/features/tasks/queries";
import { TASK_VIEWS, type TaskView } from "@/features/tasks/schema";
import { TaskDialog } from "@/features/tasks/task-dialog";
import { TaskList } from "@/features/tasks/task-list";
import { requireUser } from "@/lib/auth";
import { PRIORITIES } from "@/lib/constants";
import { todayIn } from "@/lib/dates";
import { buildQuery, enumParam, pageParam, param } from "@/lib/search-params";
import type { Priority } from "@/types";

export const metadata: Metadata = { title: "Tasks" };

const VIEWS: Record<TaskView, { label: string; empty: string }> = {
  open: { label: "All open", empty: "Add the next small thing you can do." },
  today: { label: "Today", empty: "Nothing due today. Enjoy it, or pull something forward." },
  upcoming: { label: "Upcoming", empty: "Nothing scheduled ahead." },
  overdue: { label: "Overdue", empty: "You're all caught up." },
  completed: { label: "Completed", empty: "Finished tasks will collect here." },
};

export default async function TasksPage({ searchParams }: PageProps<"/tasks">) {
  const { supabase, profile } = await requireUser();
  const params = await searchParams;
  const today = todayIn(profile.timezone);
  const view = enumParam(params, "view", TASK_VIEWS) ?? "open";
  const page = pageParam(params);
  const goals = await goalOptions(supabase);
  const { tasks, pageCount } = await listTasks(supabase, {
    view,
    today,
    page,
    q: param(params, "q"),
    priority: enumParam(params, "priority", Object.keys(PRIORITIES) as Priority[]),
    goalId: enumParam(params, "goal", goals.map((g) => g.id)),
  });

  return (
    <>
      <PageHeader title="Tasks" description="The small steps that move the big things.">
        <TaskDialog
          goals={goals}
          dueDate={view === "today" ? today : undefined}
          trigger={
            <Button>
              <Plus /> New task
            </Button>
          }
        />
      </PageHeader>
      <nav aria-label="Task views" className="mb-5 flex gap-1 overflow-x-auto overflow-y-hidden border-b [scrollbar-width:none]">
        {TASK_VIEWS.map((v) => (
          <Link
            key={v}
            href={buildQuery(params, { view: v, page: undefined })}
            aria-current={v === view ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2.5 text-sm whitespace-nowrap",
              v === view ? "border-foreground font-medium" : "text-muted-foreground hover:text-foreground border-transparent",
            )}
          >
            {VIEWS[v].label}
          </Link>
        ))}
      </nav>
      <div className="mb-4 flex flex-wrap gap-3">
        <SearchFilter placeholder="Search tasks" />
        <SelectFilter
          name="priority"
          label="Priority"
          allLabel="All priorities"
          options={Object.entries(PRIORITIES).map(([value, label]) => ({ value, label }))}
        />
        {goals.length > 0 && (
          <SelectFilter name="goal" label="Goal" allLabel="All goals" options={goals.map((g) => ({ value: g.id, label: g.title }))} />
        )}
      </div>
      {tasks.length ? (
        <TaskList tasks={tasks} goals={goals} today={today} />
      ) : (
        <EmptyState icon={ListTodo} title="No tasks here" description={VIEWS[view].empty} className="mt-6" />
      )}
      <Pagination page={page} pageCount={pageCount} params={params} />
    </>
  );
}
