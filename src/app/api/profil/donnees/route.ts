import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { favorites, notifications, reports, reviews } from "@/lib/db/schema";
import { fail } from "@/lib/api";
import { getSessionUser, publicUser } from "@/lib/auth";

/** Droit d'accès (loi 18-07) : l'utilisateur télécharge toutes ses données au format JSON */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return fail(401, "unauthorized");
  const db = await getDb();
  const [myReports, myFavorites, myNotifications, myReviews] = await Promise.all([
    db.select().from(reports).where(eq(reports.userId, user.id)),
    db.select().from(favorites).where(eq(favorites.userId, user.id)),
    db.select().from(notifications).where(eq(notifications.userId, user.id)),
    db.select().from(reviews).where(eq(reviews.userId, user.id)),
  ]);
  const data = { exportedAt: new Date().toISOString(), account: { ...publicUser(user), consentAt: user.consentAt }, reports: myReports, followedLines: myFavorites, notifications: myNotifications, reviews: myReviews };
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="winbus-mes-donnees.json"', "Cache-Control": "no-store" },
  });
}
