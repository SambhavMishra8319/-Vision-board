import { ArrowLeft, LayoutDashboard, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { boardOptions } from "@/features/boards/queries";
import { PriorityLabel, StatusBadge } from "@/features/goals/goal-bits";
import { GoalActions, GoalProgress } from "@/features/goals/goal-detail";
import { getGoal } from "@/features/goals/queries";
import { TaskDialog } from "@/features/tasks/task-dialog";
import { requireUser } from "@/lib/auth";
import { categoryLabel } from "@/lib/constants";
import { dateInTimezone, formatDate, todayIn } from "@/lib/dates";

export const metadata: Metadata = { title: "Goal" };

export default async function GoalPage({ params }: PageProps<"/goals/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase, profile } = await requireUser();
  const [detail, boards] = await Promise.all([getGoal(supabase, id), boardOptions(supabase)]);
  if (!detail) notFound();
  const { milestones, vision_boards: board, tasks, ...goal } = detail;

  const facts: [string, string | null][] = [
    ["Started", goal.start_date && formatDate(goal.start_date)],
    ["Target", goal.target_date && formatDate(goal.target_date)],
    ["Completed", goal.completed_at && formatDate(dateInTimezone(goal.completed_at, profile.timezone))],
    ["Created", formatDate(dateInTimezone(goal.created_at, profile.timezone))],
  ];

  return (
    <>
      <Link href="/goals" className="text-muted-foreground hover:text-foreground mb-6 inline-flex items-center gap-1.5 text-sm">
        <ArrowLeft className="size-4" aria-hidden="true" /> All goals
      </Link>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <StatusBadge status={goal.status} />
            <span className="text-muted-foreground text-xs">{categoryLabel(goal.category)}</span>
            <PriorityLabel priority={goal.priority} />
          </div>
          <h1 className="text-3xl font-semibold break-words">{goal.title}</h1>
          {goal.description && <p className="text-muted-foreground mt-3 whitespace-pre-line">{goal.description}</p>}
        </div>
        <div className="flex gap-2">
          <GoalActions goal={goal} boards={boards} />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <GoalProgress goal={goal} milestones={milestones} today={todayIn(profile.timezone)} />
        <aside className="space-y-6">
          <section className="bg-card rounded-2xl border p-6">
            <h2 className="sr-only">Details</h2>
            <dl className="space-y-3 text-sm">
              {facts.map(
                ([label, value]) =>
                  value && (
                    <div key={label} className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ),
              )}
            </dl>
            {board && (
              <Link href={`/boards/${board.id}`} className="bg-brand-soft mt-5 flex items-center gap-3 rounded-xl p-3 text-sm font-medium">
                <LayoutDashboard className="text-brand-ink size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{board.title}</span>
              </Link>
            )}
          </section>
          <section className="bg-card rounded-2xl border p-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Tasks</h2>
              <TaskDialog
                goals={[{ id: goal.id, title: goal.title }]}
                goalId={goal.id}
                trigger={
                  <Button variant="ghost" size="icon-sm" aria-label="Add task">
                    <Plus />
                  </Button>
                }
              />
            </div>
            {tasks.length === 0 ? (
              <p className="text-muted-foreground text-sm">No tasks linked yet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {tasks.map((t) => (
                  <li key={t.id} className={t.completed_at ? "text-muted-foreground line-through" : ""}>
                    {t.title}
                  </li>
                ))}
              </ul>
            )}
            {tasks.length > 0 && (
              <Link href={`/tasks?goal=${goal.id}`} className="text-brand-ink mt-4 inline-block text-sm hover:underline">
                Manage tasks
              </Link>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
