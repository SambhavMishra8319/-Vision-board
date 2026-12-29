"use client";

import { cn } from "cn";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Pause, Pencil, Play, Trash2 } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormDialog } from "@/components/shared/dialog-form";
import { RowMenu } from "@/components/shared/row-menu";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { useAction } from "@/hooks/use-action";
import { WEEKDAYS } from "@/lib/constants";
import { addDays, addMonths, type DateString, dateRange, formatDate, startOfMonth, startOfWeek, weekdayOf } from "@/lib/dates";
import { deleteHabit, setHabitActive, setHabitLog } from "./actions";
import { HabitDialog } from "./habit-dialog";
import type { HabitWithStats } from "./queries";
import { HABIT_COLORS, type HabitColor } from "./schema";
import { habitStats } from "./stats";

const colorOf = (c: string) => HABIT_COLORS[c as HabitColor] ?? HABIT_COLORS.sand;

function scheduleLabel(days: number[]) {
  if (days.length === 7) return "Every day";
  const key = [...days].sort().join("");
  if (key === "12345") return "Weekdays";
  if (key === "06") return "Weekends";
  return [1, 2, 3, 4, 5, 6, 0].filter((d) => days.includes(d)).map((d) => WEEKDAYS[d]).join(", ");
}

/** Optimistic log set for one habit, with stats recomputed from it. */
function useHabitLogs(habit: HabitWithStats, today: DateString) {
  const [, startTransition] = useTransition();
  const [logs, setLogs] = useOptimistic(habit.logs, (list, { date, done }: { date: DateString; done: boolean }) =>
    done ? [...new Set([...list, date])] : list.filter((d) => d !== date),
  );
  const toggle = (date: DateString) =>
    startTransition(async () => {
      const done = !logs.includes(date);
      setLogs({ date, done });
      const result = await setHabitLog({ habitId: habit.id, date, done });
      if (!result.ok) toast.error(result.error);
    });
  const stats = habitStats({ schedule: habit.schedule, logs, today, startDate: habit.start_date });
  return { logs: new Set(logs), stats, toggle };
}

export function HabitCard({ habit, today }: { habit: HabitWithStats; today: DateString }) {
  const { run } = useAction();
  const { logs, stats, toggle } = useHabitLogs(habit, today);
  const [dialog, setDialog] = useState<"edit" | "delete" | "calendar" | null>(null);
  const close = () => setDialog(null);
  const color = colorOf(habit.color);
  const monday = startOfWeek(today);

  return (
    <li className={cn("bg-card rounded-2xl border p-6", !habit.is_active && "opacity-70")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2.5 text-lg font-semibold">
            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
            <span className="break-words">{habit.name}</span>
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {habit.is_active ? scheduleLabel(habit.schedule) : "Paused"}
            {habit.description && `. ${habit.description}`}
          </p>
        </div>
        <RowMenu label={`Options for ${habit.name}`}>
          <DropdownMenuItem onSelect={() => setDialog("calendar")}>
            <CalendarDays /> Calendar
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setDialog("edit")}>
            <Pencil /> Edit
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              void run(() => setHabitActive({ id: habit.id, is_active: !habit.is_active }), {
                success: habit.is_active ? "Habit paused." : "Habit resumed.",
              })
            }
          >
            {habit.is_active ? <Pause /> : <Play />}
            {habit.is_active ? "Pause" : "Resume"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
            <Trash2 /> Delete
          </DropdownMenuItem>
        </RowMenu>
      </div>

      {habit.is_active && (
        <div className="mt-5 grid grid-cols-7 gap-1.5" role="group" aria-label={`${habit.name}, this week`}>
          {dateRange(monday, addDays(monday, 6)).map((date) => (
            <div key={date} className="text-center">
              <span className="text-muted-foreground mb-1.5 block text-[11px]" aria-hidden="true">
                {WEEKDAYS[weekdayOf(date)]}
              </span>
              <DayButton date={date} today={today} done={logs.has(date)} due={habit.schedule.includes(weekdayOf(date))} color={color} onToggle={toggle} />
            </div>
          ))}
        </div>
      )}

      <dl className="mt-5 grid grid-cols-3 gap-2 border-t pt-4">
        <Stat label="Current streak" value={days(stats.currentStreak)} />
        <Stat label="Best streak" value={days(stats.bestStreak)} />
        <Stat label="Last 30 days" value={stats.consistency === null ? "No data" : `${stats.consistency}%`} />
      </dl>

      <HabitDialog habit={habit} open={dialog === "edit"} onOpenChange={close} />
      <FormDialog
        title={habit.name}
        description="Tap a day to mark or unmark it."
        open={dialog === "calendar"}
        onOpenChange={close}
        className="sm:max-w-md"
      >
        {() => <HabitCalendar habit={habit} logs={logs} today={today} color={color} total={stats.total} onToggle={toggle} />}
      </FormDialog>
      <ConfirmDialog
        open={dialog === "delete"}
        onOpenChange={close}
        title={`Delete “${habit.name}”?`}
        description="Its full history and streaks are removed too. To keep them, pause the habit instead."
        onConfirm={() => run(() => deleteHabit({ id: habit.id }), { success: "Habit deleted." })}
      />
    </li>
  );
}

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="mt-0.5 font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function DayButton({
  date,
  today,
  done,
  due,
  color,
  onToggle,
  children,
}: {
  date: DateString;
  today: DateString;
  done: boolean;
  due: boolean;
  color: string;
  onToggle: (date: DateString) => void;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={done}
      aria-label={`${formatDate(date, { weekday: "long", month: "long", day: "numeric" })}${due ? "" : " (rest day)"}`}
      disabled={date > today}
      onClick={() => onToggle(date)}
      className={cn(
        "grid aspect-square w-full place-items-center rounded-xl border text-sm transition-colors disabled:opacity-35",
        done ? "border-transparent text-white" : due ? "bg-background enabled:hover:bg-accent" : "enabled:hover:bg-accent border-dashed",
        date === today && !done && "border-foreground",
      )}
      style={done ? { backgroundColor: color } : undefined}
    >
      {children ?? (done && <Check className="size-4" aria-hidden="true" />)}
    </button>
  );
}

function HabitCalendar({
  habit,
  logs,
  today,
  color,
  total,
  onToggle,
}: {
  habit: HabitWithStats;
  logs: Set<DateString>;
  today: DateString;
  color: string;
  total: number;
  onToggle: (date: DateString) => void;
}) {
  const [month, setMonth] = useState(startOfMonth(today));
  const end = addDays(addMonths(month, 1), -1);
  const monthDays = dateRange(month, end);
  const offset = (weekdayOf(month) + 6) % 7;
  const inMonth = monthDays.filter((d) => logs.has(d)).length;
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <Button variant="ghost" size="icon-sm" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}>
          <ChevronLeft />
        </Button>
        <p className="font-medium" aria-live="polite">
          {formatDate(month, { month: "long", year: "numeric" })}
        </p>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Next month"
          disabled={month >= startOfMonth(today)}
          onClick={() => setMonth(addMonths(month, 1))}
        >
          <ChevronRight />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
          <span key={d} className="text-muted-foreground text-center text-xs" aria-hidden="true">
            {WEEKDAYS[d]}
          </span>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={i} />
        ))}
        {monthDays.map((date) => (
          <DayButton key={date} date={date} today={today} done={logs.has(date)} due={habit.schedule.includes(weekdayOf(date))} color={color} onToggle={onToggle}>
            {Number(date.slice(8))}
          </DayButton>
        ))}
      </div>
      <p className="text-muted-foreground mt-4 text-sm">
        {days(inMonth)} this month, {total} in total
      </p>
    </div>
  );
}
