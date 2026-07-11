"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { and, eq, max } from "drizzle-orm";
import { db } from "@/db";
import { users, habits, habitChecks } from "@/db/schema";
import { auth, signIn, signOut } from "@/lib/auth";

async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user.id;
}

// --- Registration & session ---

const registerSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function register(
  _prev: { error?: string } | undefined,
  formData: FormData
): Promise<{ error?: string }> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const email = parsed.data.email.toLowerCase();
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existing) return { error: "An account with that email already exists" };

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const [user] = await db
    .insert(users)
    .values({ email, passwordHash, name: parsed.data.name })
    .returning({ id: users.id });

  // Seed a starter set the user can edit or delete
  await db.insert(habits).values([
    { userId: user.id, name: "Learning block", category: "Work", sortOrder: 0 },
    { userId: user.id, name: "Capture notes", category: "Work", sortOrder: 1 },
    { userId: user.id, name: "Pick top 1-2 priorities", category: "Work", sortOrder: 2 },
    { userId: user.id, name: "Shutdown log", category: "Work", sortOrder: 3 },
    { userId: user.id, name: "One thing just for me", category: "Home & wellbeing", sortOrder: 4 },
  ]);

  await signIn("credentials", {
    email,
    password: parsed.data.password,
    redirectTo: "/",
  });
  return {};
}

export async function login(
  _prev: { error?: string } | undefined,
  formData: FormData
): Promise<{ error?: string }> {
  try {
    await signIn("credentials", {
      email: String(formData.get("email") ?? "").toLowerCase(),
      password: String(formData.get("password") ?? ""),
      redirectTo: "/",
    });
    return {};
  } catch (err) {
    // signIn throws a redirect on success — rethrow those
    if (err instanceof Error && err.message.includes("NEXT_REDIRECT")) throw err;
    return { error: "Invalid email or password" };
  }
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}

// --- Habits ---

const habitSchema = z.object({
  name: z.string().min(1).max(120),
  category: z.enum(["Work", "Home & wellbeing"]),
});

export async function addHabit(formData: FormData) {
  const userId = await requireUserId();
  const parsed = habitSchema.safeParse({
    name: formData.get("name"),
    category: formData.get("category"),
  });
  if (!parsed.success) return;

  const [row] = await db
    .select({ maxOrder: max(habits.sortOrder) })
    .from(habits)
    .where(eq(habits.userId, userId));

  await db.insert(habits).values({
    userId,
    name: parsed.data.name,
    category: parsed.data.category,
    sortOrder: (row?.maxOrder ?? 0) + 1,
  });
  revalidatePath("/");
}

export async function deleteHabit(habitId: string) {
  const userId = await requireUserId();
  await db
    .delete(habits)
    .where(and(eq(habits.id, habitId), eq(habits.userId, userId)));
  revalidatePath("/");
}

export async function renameHabit(habitId: string, name: string) {
  const userId = await requireUserId();
  const trimmed = name.trim().slice(0, 120);
  if (!trimmed) return;
  await db
    .update(habits)
    .set({ name: trimmed })
    .where(and(eq(habits.id, habitId), eq(habits.userId, userId)));
  revalidatePath("/");
}

// --- Checks ---

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export async function toggleCheck(habitId: string, dateStr: string) {
  const userId = await requireUserId();
  if (!isoDate.safeParse(dateStr).success) return;

  // Ownership check before touching checks
  const [habit] = await db
    .select({ id: habits.id })
    .from(habits)
    .where(and(eq(habits.id, habitId), eq(habits.userId, userId)))
    .limit(1);
  if (!habit) return;

  const [existing] = await db
    .select({ id: habitChecks.id })
    .from(habitChecks)
    .where(and(eq(habitChecks.habitId, habitId), eq(habitChecks.date, dateStr)))
    .limit(1);

  if (existing) {
    await db.delete(habitChecks).where(eq(habitChecks.id, existing.id));
  } else {
    await db.insert(habitChecks).values({ habitId, date: dateStr });
  }
  revalidatePath("/");
}
