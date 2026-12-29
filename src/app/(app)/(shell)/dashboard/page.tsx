import { BookOpen, Flame, LayoutDashboard, ListTodo, Plus, Target } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ColumnChart } from "@/components/shared/charts";
import { EmptyState } from "@/components/shared/page";
import { Panel, StatTile } from "@/components/shared/stat-tile";
import { Button } from "@/components/ui/button";
import { CreateBoardDialog } from "@/features/boards/create-board-dialog";
import { boardOptions } from "@/features/boards/queries";
import { HabitChecks } from "@/features/dashboard/habit-checks";
import { type Activity, getDashboard } from "@/features/dashboard/queries";
import { GoalDialog } from "@/features/goals/goal-dialog";
import { goalOptions } from "@/features/goals/queries";
import { HabitDialog } from "@/features/habits/habit-dialog";
import { BoardPreview } from "@/features/studio/components/board-preview";
import { TaskDialog } from "@/features/tasks/task-dialog";
import { TaskList } from "@/features/tasks/task-list";
import { requireUser } from "@/lib/auth";
import { dateInTimezone, formatDate, greeting, relativeDay } from "@/lib/dates";

export const metadata: Metadata = { title: "Dashboard" };

const ACTIVITY_ICONS: Record<Activity["kind"], typeof Target> = {
  board: LayoutDashboard,
  goal: Target,
  task: ListTodo,
  habit: Flame,
  journal: BookOpen,
};

export default async function DashboardPage() {
  const { supabase, profile } = await requireUser();
  const [data, goals, boards] = await Promise.all([getDashboard(supabase, profile), goalOptions(supabase), boardOptions(supabase)]);
  const { today } = data;
  const habitsDone = data.habits.filter((h) => h.done).length;
  const firstName = profile.full_name.split(" ")[0];

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-muted-foreground text-sm">{formatDate(today, { weekday: "long", month: "long", day: "numeric" })}</p>
          <h1 className="mt-1 text-3xl font-semibold sm:text-4xl">
            {greeting(profile.timezone)}
            {firstName && `, ${firstName}`}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Quick actions">
          <CreateBoardDialog trigger={<Button><Plus /> Vision board</Button>} />
          <GoalDialog boards={boards} trigger={<Button variant="outline"><Target /> Goal</Button>} />
          <HabitDialog trigger={<Button variant="outline"><Flame /> Habit</Button>} />
          <TaskDialog goals={goals} dueDate={today} trigger={<Button variant="outline"><ListTodo /> Task</Button>} />
        </div>
      </div>

      <section aria-labelledby="boards-heading" className="mb-8">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 id="boards-heading" className="text-lg font-semibold">Your vision</h2>
          {data.boards.count > 0 && (
            <Link href="/boards" className="text-muted-foreground hover:text-foreground text-sm">
              {data.boards.count === 1 ? "1 board" : `All ${data.boards.count} boards`}
            </Link>
          )}
        </div>
        {data.boards.boards.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.boards.boards.map((b) => (
              <li key={b.id}>
                <Link href={`/boards/${b.id}`} className="group block rounded-2xl">
                  <div className="bg-muted grid aspect-[8/5] place-items-center overflow-hidden rounded-2xl border transition-shadow group-hover:shadow-lg">
                    <BoardPreview
                      doc={b.canvas}
                      urls={data.boards.urls}
                      label={`Preview of ${b.title}`}
                      className={b.canvas.width / b.canvas.height < 1.6 ? "h-full w-auto" : undefined}
                    />
                  </div>
                  <p className="mt-2.5 truncate text-sm font-medium">{b.title}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={LayoutDashboard} title="Picture it first" description="Your boards will live here. Start with a template and make it yours.">
            <CreateBoardDialog trigger={<Button>Create a vision board</Button>} />
          </EmptyState>
        )}
      </section>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Total goals" value={data.goals.total} />
        <StatTile label="Active goals" value={data.goals.active} />
        <StatTile label="Completed goals" value={data.goals.completed} />
        <StatTile label="Habits today" value={data.habits.length ? `${habitsDone}/${data.habits.length}` : "–"} detail={data.habits.length ? undefined : "None scheduled"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Today's tasks" action={<Link href="/tasks" className="text-muted-foreground hover:text-foreground text-sm">All tasks</Link>}>
          {data.tasks.length ? (
            <TaskList tasks={data.tasks} goals={goals} today={today} />
          ) : (
            <p className="text-muted-foreground py-6 text-center text-sm">Nothing due today.</p>
          )}
        </Panel>
        <Panel title="Today's habits" action={<Link href="/habits" className="text-muted-foreground hover:text-foreground text-sm">All habits</Link>}>
          {data.habits.length ? (
            <HabitChecks habits={data.habits} today={today} />
          ) : (
            <p className="text-muted-foreground py-6 text-center text-sm">No habits scheduled for today.</p>
          )}
        </Panel>
        <Panel title="This week" description="Tasks completed each day">
          {data.week.some((d) => d.value) ? (
            <ColumnChart data={data.week} unit="task" caption="Tasks completed each day this week" />
          ) : (
            <p className="text-muted-foreground py-10 text-center text-sm">Finish a task and it will show up here.</p>
          )}
        </Panel>
        <Panel title="Recent activity">
          {data.activity.length ? (
            <ul className="space-y-1">
              {data.activity.map((a) => {
                const Icon = ACTIVITY_ICONS[a.kind];
                return (
                  <li key={a.id}>
                    <Link href={a.href} className="hover:bg-accent -mx-2 flex items-center gap-3 rounded-lg px-2 py-2 text-sm">
                      <Icon className="text-brand-ink size-4 shrink-0" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate">{a.text}</span>
                      <span className="text-muted-foreground shrink-0 text-xs">{relativeDay(dateInTimezone(a.at, profile.timezone), today)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-muted-foreground py-6 text-center text-sm">What you do will be listed here.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
