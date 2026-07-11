import {
  pgTable,
  text,
  timestamp,
  integer,
  date,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

export const users = pgTable("users", {
  id: text("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const habits = pgTable(
  "habits",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    category: text("category").notNull().default("Work"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    archivedAt: timestamp("archived_at"),
  },
  (t) => [index("habits_user_idx").on(t.userId)]
);

export const habitChecks = pgTable(
  "habit_checks",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    habitId: text("habit_id")
      .notNull()
      .references(() => habits.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
  },
  (t) => [
    uniqueIndex("habit_checks_habit_date_unique").on(t.habitId, t.date),
    index("habit_checks_habit_date_idx").on(t.habitId, t.date),
  ]
);

export const usersRelations = relations(users, ({ many }) => ({
  habits: many(habits),
}));

export const habitsRelations = relations(habits, ({ one, many }) => ({
  user: one(users, { fields: [habits.userId], references: [users.id] }),
  checks: many(habitChecks),
}));

export const habitChecksRelations = relations(habitChecks, ({ one }) => ({
  habit: one(habits, { fields: [habitChecks.habitId], references: [habits.id] }),
}));
