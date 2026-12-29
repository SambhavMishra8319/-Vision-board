import { describe, expect, it } from "vitest";
import { goalsByCategory, goalSummary, habitRate, monthlyProgress, tasksPerWeek, tasksThisWeek } from "@/features/analytics/stats";
import { milestoneProgress } from "@/features/goals/progress";
import { goalSchema } from "@/features/goals/schema";
import { habitSchema } from "@/features/habits/schema";
import { habitStats } from "@/features/habits/stats";
import { taskSchema } from "@/features/tasks/schema";
import { loginSchema, newPasswordSchema, signupSchema } from "@/features/auth/schema";
import { addDays, addMonths, dateInTimezone, isDateString, relativeDay, startOfWeek } from "@/lib/dates";
import { fitWithin, checkImageFile } from "@/lib/image";
import { isProtectedPath, safeNextPath } from "@/lib/routes";
import { buildQuery, enumParam, likePattern, pageParam } from "@/lib/search-params";

describe("dates", () => {
  it("uses the calendar day of the user's timezone", () => {
    const instant = "2026-03-10T23:30:00Z";
    expect(dateInTimezone(instant, "UTC")).toBe("2026-03-10");
    expect(dateInTimezone(instant, "Asia/Kolkata")).toBe("2026-03-11");
    expect(dateInTimezone("2026-03-10T02:00:00Z", "America/New_York")).toBe("2026-03-09");
    expect(dateInTimezone(instant, "Not/AZone")).toBe("2026-03-10");
  });
  it("does arithmetic across months, years and DST", () => {
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
    expect(addDays("2026-03-08", 1)).toBe("2026-03-09");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-01");
    expect(startOfWeek("2026-03-08")).toBe("2026-03-02");
    expect(startOfWeek("2026-03-09")).toBe("2026-03-09");
  });
  it("rejects impossible dates", () => {
    expect(isDateString("2026-02-30")).toBe(false);
    expect(isDateString("2026-02-28")).toBe(true);
    expect(relativeDay("2026-03-09", "2026-03-10")).toBe("Yesterday");
  });
});

describe("habit streaks", () => {
  const every = [0, 1, 2, 3, 4, 5, 6];
  const today = "2026-03-11"; // Wednesday
  it("counts consecutive days including today", () => {
    expect(habitStats({ schedule: every, today, startDate: "2026-03-01", logs: ["2026-03-09", "2026-03-10", "2026-03-11"] })).toMatchObject({ currentStreak: 3, bestStreak: 3, total: 3 });
  });
  it("does not break while today is still open", () => {
    expect(habitStats({ schedule: every, today, startDate: "2026-03-09", logs: ["2026-03-09", "2026-03-10"] })).toMatchObject({ currentStreak: 2, consistency: 100 });
  });
  it("breaks after a missed day but remembers the best", () => {
    const s = habitStats({ schedule: every, today, startDate: "2026-03-05", logs: ["2026-03-05", "2026-03-06", "2026-03-07", "2026-03-10"] });
    expect(s).toMatchObject({ currentStreak: 1, bestStreak: 3 });
    expect(habitStats({ schedule: every, today, startDate: "2026-03-05", logs: ["2026-03-05"] }).currentStreak).toBe(0);
  });
  it("skips rest days", () => {
    const weekdays = [1, 2, 3, 4, 5];
    expect(habitStats({ schedule: weekdays, today, startDate: "2026-03-05", logs: ["2026-03-05", "2026-03-06", "2026-03-09", "2026-03-10"] }).currentStreak).toBe(4);
  });
  it("ignores duplicate and future dates", () => {
    expect(habitStats({ schedule: every, today, startDate: today, logs: [today, today, "2027-01-01"] }).total).toBe(1);
  });
  it("has no consistency before anything was due", () => {
    expect(habitStats({ schedule: every, today, startDate: today, logs: [] }).consistency).toBeNull();
  });
});

describe("goal progress", () => {
  it("is derived from milestones", () => {
    const m = (done: number, total: number) => Array.from({ length: total }, (_, i) => ({ is_completed: i < done }));
    expect(milestoneProgress([])).toBeNull();
    expect(milestoneProgress(m(0, 3))).toBe(0);
    expect(milestoneProgress(m(1, 3))).toBe(33);
    expect(milestoneProgress(m(3, 3))).toBe(100);
  });
});

describe("analytics", () => {
  const goals = [
    { status: "completed" as const, progress: 100, category: "career", completed_at: "2026-03-01T03:00:00Z" },
    { status: "in_progress" as const, progress: 50, category: "travel", completed_at: null },
    { status: "not_started" as const, progress: 0, category: "career", completed_at: null },
  ];
  it("summarises goals and handles none", () => {
    expect(goalSummary(goals)).toEqual({ total: 3, active: 1, completed: 1, overall: 50 });
    expect(goalSummary([])).toEqual({ total: 0, active: 0, completed: 0, overall: null });
    expect(goalsByCategory(goals, (c) => c)).toEqual([{ label: "career", value: 2 }, { label: "travel", value: 1 }]);
  });
  it("buckets tasks by local day and week", () => {
    const times = ["2026-03-09T01:00:00Z", "2026-03-10T12:00:00Z"];
    expect(tasksThisWeek(times, "UTC", "2026-03-11").map((p) => p.value)).toEqual([1, 1, 0, 0, 0, 0, 0]);
    // 01:00 UTC on Monday is still Sunday, in the previous week, in New York.
    expect(tasksPerWeek(times, "America/New_York", "2026-03-11", 2).map((p) => p.value)).toEqual([1, 1]);
  });
  it("groups months in the user's timezone", () => {
    const months = monthlyProgress({ goals, completedTasks: [], logs: ["2026-03-02"] }, "America/New_York", "2026-03-11", 2);
    expect(months.map((m) => [m.key, m.goals, m.habits])).toEqual([["2026-02", 1, 0], ["2026-03", 0, 1]]);
  });
  it("computes habit rate for past and unstarted periods", () => {
    const habit = { schedule: [0, 1, 2, 3, 4, 5, 6], start_date: "2026-03-02", logs: ["2026-03-02", "2026-03-03"] };
    expect(habitRate([habit], "2026-03-02", "2026-03-05", "2026-03-11")).toBe(50);
    expect(habitRate([habit], "2026-02-01", "2026-02-07", "2026-03-11")).toBeNull();
  });
});

describe("validation", () => {
  it("validates signup and login", () => {
    expect(signupSchema.safeParse({ fullName: "Asha", email: "a@example.com", password: "longenough" }).success).toBe(true);
    expect(signupSchema.safeParse({ fullName: " ", email: "a@example.com", password: "longenough" }).success).toBe(false);
    expect(signupSchema.safeParse({ fullName: "Asha", email: "nope", password: "longenough" }).success).toBe(false);
    expect(signupSchema.safeParse({ fullName: "Asha", email: "a@example.com", password: "short" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@example.com", password: "" }).success).toBe(false);
    expect(newPasswordSchema.safeParse({ password: "longenough", confirm: "different" }).success).toBe(false);
  });
  it("normalises goal and task input", () => {
    const base = { title: " Run ", description: "", category: "health", start_date: "", target_date: "", priority: "high", status: "not_started", vision_board_id: "none" };
    expect(goalSchema.parse(base)).toMatchObject({ title: "Run", start_date: null, vision_board_id: null });
    expect(goalSchema.safeParse({ ...base, start_date: "2026-05-01", target_date: "2026-04-01" }).success).toBe(false);
    expect(taskSchema.safeParse({ title: "", description: "", due_date: null, priority: "low", goal_id: null }).success).toBe(false);
  });
  it("strips fields a client should not control", () => {
    const parsed = taskSchema.parse({ title: "x", description: "", due_date: null, priority: "low", goal_id: null, user_id: "someone-else" });
    expect(parsed).not.toHaveProperty("user_id");
  });
  it("needs at least one valid habit day", () => {
    const habit = { name: "Read", description: "", color: "sage" };
    expect(habitSchema.safeParse({ ...habit, schedule: [] }).success).toBe(false);
    expect(habitSchema.safeParse({ ...habit, schedule: [7] }).success).toBe(false);
    expect(habitSchema.parse({ ...habit, schedule: [3, 1, 3] }).schedule).toEqual([1, 3]);
  });
  it("checks images", () => {
    expect(() => checkImageFile({ type: "image/svg+xml", size: 10 })).toThrow();
    expect(() => checkImageFile({ type: "image/png", size: 9e9 })).toThrow();
    expect(fitWithin(4000, 2000, 2000)).toEqual({ width: 2000, height: 1000 });
    expect(fitWithin(100, 50, 2000)).toEqual({ width: 100, height: 50 });
  });
});

describe("routing", () => {
  it("protects app routes only", () => {
    for (const p of ["/dashboard", "/boards/123", "/journal", "/settings"]) expect(isProtectedPath(p)).toBe(true);
    for (const p of ["/", "/login", "/privacy", "/boardsx"]) expect(isProtectedPath(p)).toBe(false);
  });
  it("blocks open redirects", () => {
    expect(safeNextPath("/goals?x=1")).toBe("/goals?x=1");
    for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "javascript:alert(1)", "", null]) {
      expect(safeNextPath(bad), String(bad)).toBe("/dashboard");
    }
  });
  it("parses filters defensively", () => {
    expect(enumParam({ s: "bad" }, "s", ["a"])).toBeUndefined();
    expect(pageParam({ page: "-3" })).toBe(1);
    expect(likePattern("50%_")).toBe("%50\\%\\_%");
    expect(buildQuery({ q: "x", page: "2" }, { page: undefined })).toBe("?q=x");
  });
});
