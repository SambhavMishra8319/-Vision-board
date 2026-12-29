import { addDays, type DateString, dateRange, weekdayOf } from "@/lib/dates";

type Input = { schedule: number[]; logs: Iterable<DateString>; today: DateString; startDate: DateString };

export type HabitStats = {
  currentStreak: number;
  bestStreak: number;
  total: number;
  /** Completed share of scheduled days over the last 30 days, or null if none were due. */
  consistency: number | null;
};

/**
 * A logged day extends the streak, a missed scheduled day ends it, and an
 * unscheduled day without a log is skipped. Today never counts as missed.
 */
export function habitStats({ schedule, logs, today, startDate }: Input): HabitStats {
  const done = new Set([...logs].filter((d) => d <= today));
  const first = [...done].reduce((min, d) => (d < min ? d : min), startDate);

  let run = 0;
  let best = 0;
  for (const day of dateRange(first, today)) {
    if (done.has(day)) best = Math.max(best, ++run);
    else if (day !== today && schedule.includes(weekdayOf(day))) run = 0;
  }

  const windowStart = addDays(today, -29);
  const rate = completionRate({
    schedule,
    done,
    from: first > windowStart ? first : windowStart,
    to: today,
    today,
  });
  return { currentStreak: run, bestStreak: best, total: done.size, consistency: rate.percent };
}

export function completionRate({
  schedule,
  done,
  from,
  to,
  today,
}: {
  schedule: number[];
  done: ReadonlySet<DateString>;
  from: DateString;
  to: DateString;
  today: DateString;
}) {
  // Today counts only once it is done, so an unfinished day doesn't look like a miss.
  const due = dateRange(from, to < today ? to : today).filter(
    (d) => schedule.includes(weekdayOf(d)) && (d !== today || done.has(d)),
  );
  const completed = due.filter((d) => done.has(d)).length;
  return {
    due: due.length,
    completed,
    percent: due.length ? Math.round((100 * completed) / due.length) : null,
  };
}
