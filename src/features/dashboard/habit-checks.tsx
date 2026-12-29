"use client";

import { cn } from "cn";
import { Check } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { setHabitLog } from "@/features/habits/actions";
import { HABIT_COLORS, type HabitColor } from "@/features/habits/schema";
import type { DateString } from "@/lib/dates";

type Item = { id: string; name: string; color: string; done: boolean };

export function HabitChecks({ habits, today }: { habits: Item[]; today: DateString }) {
  return (
    <ul className="grid gap-2">
      {habits.map((h) => (
        <HabitCheck key={h.id} habit={h} today={today} />
      ))}
    </ul>
  );
}

function HabitCheck({ habit, today }: { habit: Item; today: DateString }) {
  const [, startTransition] = useTransition();
  const [done, setDone] = useOptimistic(habit.done);
  const color = HABIT_COLORS[habit.color as HabitColor] ?? HABIT_COLORS.sand;
  return (
    <li>
      <button
        type="button"
        aria-pressed={done}
        className="hover:bg-accent flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm"
        onClick={() =>
          startTransition(async () => {
            setDone(!done);
            const result = await setHabitLog({ habitId: habit.id, date: today, done: !done });
            if (!result.ok) toast.error(result.error);
          })
        }
      >
        <span
          className={cn("grid size-6 shrink-0 place-items-center rounded-full border-2", done && "text-white")}
          style={{ borderColor: color, backgroundColor: done ? color : undefined }}
        >
          {done && <Check className="size-3.5" aria-hidden="true" />}
        </span>
        <span className={cn("truncate", done && "text-muted-foreground")}>{habit.name}</span>
      </button>
    </li>
  );
}
