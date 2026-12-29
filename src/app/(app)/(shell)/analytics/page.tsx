import { ChartNoAxesColumn } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ColumnChart, PercentLineChart, RankedBars } from "@/components/shared/charts";
import { EmptyState, PageHeader } from "@/components/shared/page";
import { Panel, StatTile } from "@/components/shared/stat-tile";
import { Button } from "@/components/ui/button";
import { getAnalytics } from "@/features/analytics/queries";
import { requireUser } from "@/lib/auth";
import { categoryLabel } from "@/lib/constants";
import { dateInTimezone, formatDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Analytics" };

const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="text-muted-foreground py-8 text-center text-sm">{children}</p>
);

export default async function AnalyticsPage() {
  const { supabase, profile } = await requireUser();
  const data = await getAnalytics(supabase, profile.timezone);
  const header = <PageHeader title="Analytics" description="What you've done, counted from your own records." />;

  if (!data.hasData) {
    return (
      <>
        {header}
        <EmptyState
          icon={ChartNoAxesColumn}
          title="Nothing to chart yet"
          description="Once you have a goal, a habit or a finished task, your progress shows up here."
        >
          <Button asChild>
            <Link href="/goals">Set a goal</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/habits">Add a habit</Link>
          </Button>
        </EmptyState>
      </>
    );
  }

  const { summary } = data;
  return (
    <>
      {header}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatTile label="Total goals" value={summary.total} />
        <StatTile label="Active goals" value={summary.active} />
        <StatTile label="Completed goals" value={summary.completed} />
        <StatTile label="Overall progress" value={summary.overall === null ? "–" : `${summary.overall}%`} detail="Average across goals" />
        <StatTile label="Habit consistency" value={data.consistency === null ? "–" : `${data.consistency}%`} detail="Last 30 days" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Tasks completed" description="Per week, by the Monday it started">
          {data.weeklyTasks.some((p) => p.value) ? (
            <ColumnChart data={data.weeklyTasks} unit="task" caption="Tasks completed per week" />
          ) : (
            <Empty>No tasks finished in the last eight weeks.</Empty>
          )}
        </Panel>
        <Panel title="Habit consistency" description="Share of planned check-ins done each week">
          {data.weeklyHabits.some((p) => p.value !== null) ? (
            <PercentLineChart data={data.weeklyHabits} caption="Habit consistency per week" />
          ) : (
            <Empty>Check in to a habit to see your rhythm.</Empty>
          )}
        </Panel>
        <Panel title="Goals by category">
          {data.categories.length ? (
            <RankedBars data={data.categories} unit="goal" caption="Goals by category" />
          ) : (
            <Empty>No goals yet.</Empty>
          )}
        </Panel>
        <Panel title="Monthly progress">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-muted-foreground text-right text-xs">
                  <th scope="col" className="pb-2 text-left font-normal">Month</th>
                  <th scope="col" className="pb-2 font-normal">Goals achieved</th>
                  <th scope="col" className="pb-2 font-normal">Tasks</th>
                  <th scope="col" className="pb-2 font-normal">Check-ins</th>
                </tr>
              </thead>
              <tbody>
                {data.months.map((m) => (
                  <tr key={m.key} className="border-t text-right tabular-nums">
                    <th scope="row" className="py-2.5 text-left font-normal">{m.label}</th>
                    <td>{m.goals}</td>
                    <td>{m.tasks}</td>
                    <td>{m.habits}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Goals achieved" className="lg:col-span-2">
          {data.completedGoals.length ? (
            <ul className="divide-y">
              {data.completedGoals.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <Link href={`/goals/${g.id}`} className="font-medium hover:underline">
                    {g.title}
                  </Link>
                  <span className="text-muted-foreground">
                    {categoryLabel(g.category)}, {formatDate(dateInTimezone(g.completed_at!, data.timezone))}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Your first completed goal will be listed here.</Empty>
          )}
        </Panel>
      </div>
    </>
  );
}
