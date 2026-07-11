import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import {
  weekDays,
  toISODate,
  addDays,
  startOfWeek,
  completionStats,
} from "@/domain/week";
import { logout } from "@/lib/actions";
import { WeekGrid } from "@/components/WeekGrid";
import { AddHabitForm } from "@/components/AddHabitForm";
import Link from "next/link";

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const params = await searchParams;
  const anchor = params.week
    ? new Date(`${params.week}T00:00:00`)
    : new Date();
  const validAnchor = isNaN(anchor.getTime()) ? new Date() : anchor;

  const days = weekDays(validAnchor);
  const isoDays = days.map(toISODate);
  const monday = startOfWeek(validAnchor);

  const userHabits = await db.query.habits.findMany({
    where: (habits, { and, eq, isNull }) =>
      and(eq(habits.userId, userId), isNull(habits.archivedAt)),
    orderBy: (habits, { asc }) => [asc(habits.category), asc(habits.sortOrder)],
    with: {
      checks: {
        where: (checks, { and, gte, lte }) =>
          and(gte(checks.date, isoDays[0]), lte(checks.date, isoDays[6])),
      },
    },
  });

  const habitViews = userHabits.map((h) => ({
    id: h.id,
    name: h.name,
    category: h.category,
    checkedDates: new Set(h.checks.map((c) => c.date)),
  }));

  const stats = completionStats(habitViews, isoDays);

  const prevWeek = toISODate(addDays(monday, -7));
  const nextWeek = toISODate(addDays(monday, 7));
  const rangeLabel = `${formatShort(days[0])} – ${formatShort(days[6])}`;

  return (
    <main className="page">
      <div className="topbar">
        <h1>Habit tracker</h1>
        <div className="who">
          <span>{session.user.name ?? session.user.email}</span>
          <form action={logout}>
            <button type="submit" className="linklike">
              Sign out
            </button>
          </form>
        </div>
      </div>

      <div className="summary">
        <div className="metric">
          <p className="label">This week</p>
          <p className="value">{stats.percent}%</p>
        </div>
        <div className="metric">
          <p className="label">Checks</p>
          <p className="value">
            {stats.done} / {stats.total}
          </p>
        </div>
        <div className="metric">
          <p className="label">Best habit</p>
          <p className="value" style={{ fontSize: 15, lineHeight: "30px" }}>
            {stats.bestHabit ?? "—"}
          </p>
        </div>
      </div>

      <div className="weeknav">
        <Link href={`/?week=${prevWeek}`}>← Previous</Link>
        <span className="range">{rangeLabel}</span>
        <Link href={`/?week=${nextWeek}`}>Next →</Link>
      </div>

      <WeekGrid
        habits={habitViews.map((h) => ({
          id: h.id,
          name: h.name,
          category: h.category,
          checkedDates: Array.from(h.checkedDates),
        }))}
        isoDays={isoDays}
      />

      <AddHabitForm />
    </main>
  );
}

function formatShort(d: Date): string {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
