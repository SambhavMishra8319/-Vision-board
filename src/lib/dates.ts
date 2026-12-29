/**
 * Calendar dates are plain "YYYY-MM-DD" strings in the user's timezone. All
 * arithmetic is done in UTC on those strings so DST never shifts a day.
 */
export type DateString = string;

const DAY_MS = 86_400_000;

export function isValidTimezone(tz: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz.length > 0;
  } catch {
    return false;
  }
}

/** The calendar date of an instant as seen in `timezone`. */
export function dateInTimezone(instant: Date | string, timezone: string): DateString {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: isValidTimezone(timezone) ? timezone : "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(instant));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export const todayIn = (timezone: string) => dateInTimezone(new Date(), timezone);

export function isDateString(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

const toMs = (date: DateString) => Date.parse(`${date}T00:00:00Z`);

export const addDays = (date: DateString, days: number): DateString =>
  new Date(toMs(date) + days * DAY_MS).toISOString().slice(0, 10);

export const diffDays = (later: DateString, earlier: DateString) =>
  Math.round((toMs(later) - toMs(earlier)) / DAY_MS);

/** 0 = Sunday ... 6 = Saturday */
export const weekdayOf = (date: DateString) => new Date(toMs(date)).getUTCDay();

/** Monday of the week containing `date`. */
export const startOfWeek = (date: DateString) => addDays(date, -((weekdayOf(date) + 6) % 7));

export const startOfMonth = (date: DateString): DateString => `${date.slice(0, 7)}-01`;

export function addMonths(date: DateString, months: number): DateString {
  const [y, m] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + months, 1)).toISOString().slice(0, 10);
}

export const dateRange = (start: DateString, end: DateString): DateString[] =>
  Array.from({ length: Math.max(0, diffDays(end, start) + 1) }, (_, i) => addDays(start, i));

export function formatDate(
  date: DateString,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" },
) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(toMs(date));
}

export function relativeDay(date: DateString, today: DateString) {
  const diff = diffDays(date, today);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff < -1) return `${-diff} days ago`;
  if (diff < 7) return formatDate(date, { weekday: "long" });
  return formatDate(date);
}

export function greeting(timezone: string, now = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: isValidTimezone(timezone) ? timezone : "UTC",
      hour: "2-digit",
      hour12: false,
    }).format(now),
  );
  if (hour < 5) return "Good night";
  if (hour < 12) return "Good morning";
  return hour < 18 ? "Good afternoon" : "Good evening";
}
