import { Flame, Plus } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState, PageHeader } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { HabitCard } from "@/features/habits/habit-card";
import { HabitDialog } from "@/features/habits/habit-dialog";
import { listHabits } from "@/features/habits/queries";
import { requireUser } from "@/lib/auth";
import { todayIn } from "@/lib/dates";

export const metadata: Metadata = { title: "Habits" };

export default async function HabitsPage() {
  const { supabase, profile } = await requireUser();
  const today = todayIn(profile.timezone);
  const habits = await listHabits(supabase, today);
  const newHabit = (
    <HabitDialog
      trigger={
        <Button>
          <Plus /> New habit
        </Button>
      }
    />
  );
  return (
    <>
      <PageHeader title="Habits" description="Small things, repeated. Rest days never break a streak.">
        {newHabit}
      </PageHeader>
      {habits.length ? (
        <ul className="grid items-start gap-4 md:grid-cols-2">
          {habits.map((habit) => (
            <HabitCard key={habit.id} habit={habit} today={today} />
          ))}
        </ul>
      ) : (
        <EmptyState icon={Flame} title="Start with one habit" description="Choose something small enough to do on a bad day.">
          {newHabit}
        </EmptyState>
      )}
    </>
  );
}
