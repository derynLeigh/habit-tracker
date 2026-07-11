import { describe, it, expect } from "vitest";
import {
  startOfWeek,
  weekDays,
  toISODate,
  addDays,
  completionStats,
  isToday,
} from "./week";

describe("startOfWeek", () => {
  it("returns Monday for a mid-week date", () => {
    // Wed 1 July 2026
    const wed = new Date(2026, 6, 1);
    expect(toISODate(startOfWeek(wed))).toBe("2026-06-29"); // Monday
  });

  it("returns the same day when given a Monday", () => {
    const mon = new Date(2026, 5, 29);
    expect(toISODate(startOfWeek(mon))).toBe("2026-06-29");
  });

  it("returns the preceding Monday for a Sunday", () => {
    const sun = new Date(2026, 6, 5);
    expect(toISODate(startOfWeek(sun))).toBe("2026-06-29");
  });
});

describe("weekDays", () => {
  it("returns seven consecutive days starting Monday", () => {
    const days = weekDays(new Date(2026, 6, 1));
    expect(days).toHaveLength(7);
    expect(toISODate(days[0])).toBe("2026-06-29");
    expect(toISODate(days[6])).toBe("2026-07-05");
  });

  it("crosses month boundaries correctly", () => {
    const days = weekDays(new Date(2026, 0, 1)); // Thu 1 Jan 2026
    expect(toISODate(days[0])).toBe("2025-12-29");
    expect(toISODate(days[6])).toBe("2026-01-04");
  });
});

describe("addDays", () => {
  it("adds and subtracts days immutably", () => {
    const d = new Date(2026, 6, 1);
    expect(toISODate(addDays(d, 7))).toBe("2026-07-08");
    expect(toISODate(addDays(d, -7))).toBe("2026-06-24");
    expect(toISODate(d)).toBe("2026-07-01"); // original untouched
  });
});

describe("completionStats", () => {
  const days = weekDays(new Date(2026, 6, 1)).map(toISODate);

  it("returns 0% for no habits", () => {
    expect(completionStats([], days)).toEqual({
      done: 0,
      total: 0,
      percent: 0,
      bestHabit: null,
    });
  });

  it("computes percentage across habits and days", () => {
    const habits = [
      { id: "a", name: "Learning block", checkedDates: new Set([days[0], days[1]]) },
      { id: "b", name: "Notes", checkedDates: new Set<string>() },
    ];
    const stats = completionStats(habits, days);
    expect(stats.done).toBe(2);
    expect(stats.total).toBe(14);
    expect(stats.percent).toBe(14); // round(2/14*100)
  });

  it("identifies the best habit by checks within the window", () => {
    const habits = [
      { id: "a", name: "A", checkedDates: new Set([days[0]]) },
      { id: "b", name: "B", checkedDates: new Set([days[0], days[1], days[2]]) },
    ];
    expect(completionStats(habits, days).bestHabit).toBe("B");
  });

  it("ignores checks outside the given window", () => {
    const habits = [
      { id: "a", name: "A", checkedDates: new Set(["2020-01-01"]) },
    ];
    expect(completionStats(habits, days).done).toBe(0);
    expect(completionStats(habits, days).bestHabit).toBeNull();
  });
});

describe("isToday", () => {
  it("matches only the current date", () => {
    const now = new Date();
    expect(isToday(toISODate(now))).toBe(true);
    expect(isToday(toISODate(addDays(now, 1)))).toBe(false);
  });
});
