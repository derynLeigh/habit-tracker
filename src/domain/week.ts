/**
 * Pure domain logic for the weekly habit view.
 * No framework or database dependencies — everything here is unit-testable.
 * Weeks start on Monday. Dates are handled as local calendar dates and
 * serialised as ISO strings (YYYY-MM-DD) at the boundary.
 */

export type HabitWithChecks = {
  id: string;
  name: string;
  checkedDates: Set<string>; // ISO dates on which this habit was checked
};

export type CompletionStats = {
  done: number;
  total: number;
  percent: number;
  bestHabit: string | null;
};

/** Monday-start week containing the given date. */
export function startOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0 = Sun … 6 = Sat
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

/** The seven days (Mon–Sun) of the week containing the given date. */
export function weekDays(date: Date): Date[] {
  const monday = startOfWeek(date);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** Immutable date arithmetic in whole days. */
export function addDays(date: Date, days: number): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

/** Local calendar date as YYYY-MM-DD. */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isToday(isoDate: string): boolean {
  return isoDate === toISODate(new Date());
}

/** Completion summary for a set of habits over a window of ISO dates. */
export function completionStats(
  habits: HabitWithChecks[],
  windowDates: string[]
): CompletionStats {
  const total = habits.length * windowDates.length;
  let done = 0;
  let bestHabit: string | null = null;
  let bestCount = 0;

  for (const habit of habits) {
    let count = 0;
    for (const date of windowDates) {
      if (habit.checkedDates.has(date)) count += 1;
    }
    done += count;
    if (count > bestCount) {
      bestCount = count;
      bestHabit = habit.name;
    }
  }

  return {
    done,
    total,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
    bestHabit,
  };
}
