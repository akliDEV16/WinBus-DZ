import { eq } from "drizzle-orm";
import { z } from "zod";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { confirmations, favorites, liveBuses, notifications, pushSubscriptions, reports, reviews, users } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { endSession, getSessionUser, publicUser } from "@/lib/auth";
import { LOCALE_COOKIE } from "@/i18n/config";
import { invalidateSnapshot } from "@/lib/data";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return fail(401, "unauthorized");
  return ok({ user: publicUser(user) });
}

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  homeStopId: z.string().max(60).nullable().optional(),
  notifyEmail: z.boolean().optional(),
  notifyPush: z.boolean().optional(),
  locale: z.enum(["fr", "en", "ar"]).optional(),
});

/** Mise à jour du profil */
export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return fail(401, "unauthorized");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const db = await getDb();
  await db.update(users).set(body).where(eq(users.id, user.id));
  if (body.locale) (await cookies()).set(LOCALE_COOKIE, body.locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  invalidateSnapshot();
  return ok({ done: true });
}

/**
 * Droit à l'effacement (loi 18-07) : suppression du compte.
 * Les signalements sont conservés sans lien avec la personne (anonymisés) pour les statistiques.
 */
export async function DELETE() {
  const user = await getSessionUser();
  if (!user) return fail(401, "unauthorized");
  if (user.role === "admin") return fail(403, "forbidden");
  const db = await getDb();
  await db.update(reports).set({ userId: null }).where(eq(reports.userId, user.id));
  await db.delete(confirmations).where(eq(confirmations.userId, user.id));
  await db.delete(favorites).where(eq(favorites.userId, user.id));
  await db.delete(notifications).where(eq(notifications.userId, user.id));
  await db.delete(pushSubscriptions).where(eq(pushSubscriptions.userId, user.id));
  await db.delete(reviews).where(eq(reviews.userId, user.id));
  await db.delete(liveBuses).where(eq(liveBuses.driverId, user.id));
  await db.delete(users).where(eq(users.id, user.id));
  await endSession();
  invalidateSnapshot();
  return ok({ done: true });
}
