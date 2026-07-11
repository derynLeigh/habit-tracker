"use client";

import { useOptimistic, useTransition } from "react";
import { toggleCheck, deleteHabit } from "@/lib/actions";
import { isToday } from "@/domain/week";

type HabitView = {
  id: string;
  name: string;
  category: string;
  checkedDates: string[];
};

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function WeekGrid({
  habits,
  isoDays,
}: {
  habits: HabitView[];
  isoDays: string[];
}) {
  const [isPending, startTransition] = useTransition();
  const [optimistic, applyOptimistic] = useOptimistic(
    habits,
    (state, toggle: { habitId: string; date: string }) =>
      state.map((h) =>
        h.id !== toggle.habitId
          ? h
          : {
              ...h,
              checkedDates: h.checkedDates.includes(toggle.date)
                ? h.checkedDates.filter((d) => d !== toggle.date)
                : [...h.checkedDates, toggle.date],
            }
      )
  );

  if (optimistic.length === 0) {
    return (
      <div className="grid-card">
        <p className="empty">No habits yet. Add your first one below.</p>
      </div>
    );
  }

  const categories = Array.from(new Set(optimistic.map((h) => h.category)));

  return (
    <div className="grid-card">
      <table className="habits">
        <thead>
          <tr>
            <th style={{ textAlign: "left", paddingLeft: 14 }}>Habit</th>
            {isoDays.map((d, i) => (
              <th key={d} className={isToday(d) ? "today" : undefined}>
                {DAY_LABELS[i]}
              </th>
            ))}
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {categories.map((cat) => (
            <CategoryRows
              key={cat}
              category={cat}
              habits={optimistic.filter((h) => h.category === cat)}
              isoDays={isoDays}
              onToggle={(habitId, date) =>
                startTransition(async () => {
                  applyOptimistic({ habitId, date });
                  await toggleCheck(habitId, date);
                })
              }
              pending={isPending}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CategoryRows({
  category,
  habits,
  isoDays,
  onToggle,
  pending,
}: {
  category: string;
  habits: HabitView[];
  isoDays: string[];
  onToggle: (habitId: string, date: string) => void;
  pending: boolean;
}) {
  return (
    <>
      <tr className="category-row">
        <td colSpan={isoDays.length + 2}>{category}</td>
      </tr>
      {habits.map((h) => (
        <tr key={h.id}>
          <td className="habit-name">
            <div className="name">{h.name}</div>
          </td>
          {isoDays.map((d) => {
            const checked = h.checkedDates.includes(d);
            return (
              <td key={d} className={isToday(d) ? "today" : undefined}>
                <button
                  type="button"
                  className="check"
                  data-checked={checked}
                  aria-pressed={checked}
                  aria-label={`${h.name}, ${d}${checked ? ", done" : ""}`}
                  disabled={pending}
                  onClick={() => onToggle(h.id, d)}
                >
                  ✓
                </button>
              </td>
            );
          })}
          <td>
            <button
              type="button"
              className="del"
              aria-label={`Remove ${h.name}`}
              onClick={() => {
                if (confirm(`Remove "${h.name}" and its history?`)) {
                  void deleteHabit(h.id);
                }
              }}
            >
              ×
            </button>
          </td>
        </tr>
      ))}
    </>
  );
}
