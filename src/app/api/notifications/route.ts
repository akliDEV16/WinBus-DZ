import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { fail, ok } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";

/** Notifications de l'utilisateur connecté (les 40 dernières) */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return fail(401, "unauthorized");
  const db = await getDb();
  const rows = await db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(40);
  return ok({ notifications: rows, unread: rows.filter((n) => !n.read).length });
}
