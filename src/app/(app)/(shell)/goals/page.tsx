import { Plus, Target } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SearchFilter, SelectFilter } from "@/components/shared/filters";
import { EmptyState, PageHeader } from "@/components/shared/page";
import { Pagination } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import { boardOptions } from "@/features/boards/queries";
import { PriorityLabel, ProgressBar, StatusBadge } from "@/features/goals/goal-bits";
import { GoalDialog } from "@/features/goals/goal-dialog";
import { type GoalListItem, listGoals } from "@/features/goals/queries";
import { requireUser } from "@/lib/auth";
import { CATEGORIES, CATEGORY_IDS, categoryLabel, GOAL_STATUSES, PRIORITIES } from "@/lib/constants";
import { formatDate, relativeDay, todayIn } from "@/lib/dates";
import { enumParam, pageParam, param } from "@/lib/search-params";
import type { GoalStatus, Priority } from "@/types";

export const metadata: Metadata = { title: "Goals" };

export default async function GoalsPage({ searchParams }: PageProps<"/goals">) {
  const { supabase, profile } = await requireUser();
  const params = await searchParams;
  const filters = {
    q: param(params, "q"),
    status: enumParam(params, "status", Object.keys(GOAL_STATUSES) as GoalStatus[]),
    category: enumParam(params, "category", CATEGORY_IDS),
    priority: enumParam(params, "priority", Object.keys(PRIORITIES) as Priority[]),
  };
  const page = pageParam(params);
  const [{ goals, pageCount }, boards] = await Promise.all([
    listGoals(supabase, { ...filters, sort: param(params, "sort"), page }),
    boardOptions(supabase),
  ]);
  const today = todayIn(profile.timezone);
  const filtered = Object.values(filters).some(Boolean) || page > 1;
  const newGoal = (
    <GoalDialog
      boards={boards}
      trigger={
        <Button>
          <Plus /> New goal
        </Button>
      }
    />
  );

  return (
    <>
      <PageHeader title="Goals" description="What you're working towards, and how far you've come.">
        {newGoal}
      </PageHeader>
      <div className="mb-8 flex flex-wrap gap-3">
        <SearchFilter placeholder="Search goals" />
        <SelectFilter
          name="status"
          label="Status"
          allLabel="All statuses"
          options={Object.entries(GOAL_STATUSES).map(([value, label]) => ({ value, label }))}
        />
        <SelectFilter
          name="category"
          label="Category"
          allLabel="All categories"
          options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
        />
        <SelectFilter
          name="priority"
          label="Priority"
          allLabel="All priorities"
          options={Object.entries(PRIORITIES).map(([value, label]) => ({ value, label }))}
        />
        <SelectFilter
          name="sort"
          label="Sort by"
          options={[
            { value: "deadline", label: "Deadline" },
            { value: "newest", label: "Newest" },
            { value: "progress", label: "Most progress" },
          ]}
        />
      </div>
      {goals.length > 0 ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {goals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} today={today} />
          ))}
        </ul>
      ) : filtered ? (
        <EmptyState icon={Target} title="No goals match" description="Try removing a filter.">
          <Button asChild variant="outline">
            <Link href="/goals">Clear filters</Link>
          </Button>
        </EmptyState>
      ) : (
        <EmptyState icon={Target} title="Set your first goal" description="Pick one thing from your board and give it a date.">
          {newGoal}
        </EmptyState>
      )}
      <Pagination page={page} pageCount={pageCount} params={params} />
    </>
  );
}

function GoalCard({ goal, today }: { goal: GoalListItem; today: string }) {
  const done = goal.milestones.filter((m) => m.is_completed).length;
  const late = goal.target_date && goal.target_date < today && goal.status !== "completed";
  return (
    <li>
      <Link href={`/goals/${goal.id}`} className="bg-card flex h-full flex-col gap-5 rounded-2xl border p-6 transition-shadow hover:shadow-md">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
            <StatusBadge status={goal.status} />
            <span className="text-muted-foreground text-xs">{categoryLabel(goal.category)}</span>
            <PriorityLabel priority={goal.priority} />
          </div>
          <h2 className="text-lg font-semibold break-words">{goal.title}</h2>
          {goal.description && <p className="text-muted-foreground mt-1.5 line-clamp-2 text-sm">{goal.description}</p>}
        </div>
        <div className="mt-auto">
          <div className="mb-2 flex justify-between text-sm">
            <span className="text-muted-foreground">
              {goal.milestones.length ? `${done} of ${goal.milestones.length} milestones` : "Progress"}
            </span>
            <span className="font-medium tabular-nums">{goal.progress}%</span>
          </div>
          <ProgressBar value={goal.progress} label={`Progress on ${goal.title}`} />
          {goal.target_date && (
            <p className={`mt-3 text-xs ${late ? "text-destructive" : "text-muted-foreground"}`}>
              {late ? `Was due ${formatDate(goal.target_date)}` : `Due ${relativeDay(goal.target_date, today)}`}
            </p>
          )}
        </div>
      </Link>
    </li>
  );
}
