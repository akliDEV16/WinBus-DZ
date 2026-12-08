import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { fail, ok } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";

export async function POST() {
  const user = await getSessionUser();
  if (!user) return fail(401, "unauthorized");
  const db = await getDb();
  await db.update(notifications).set({ read: true }).where(eq(notifications.userId, user.id));
  return ok({ done: true });
}
