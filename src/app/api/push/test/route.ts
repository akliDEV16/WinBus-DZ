import { getDb } from "@/lib/db";
import { fail, ok } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import { notifyUsers } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";

/** Envoie une notification de test à l'utilisateur connecté */
export async function POST() {
  const user = await getSessionUser();
  if (!user) return fail(401, "unauthorized");
  if (!rateLimit(`pushtest:${user.id}`, 3, 60_000)) return fail(429, "too_many_requests");
  const db = await getDb();
  await notifyUsers(db, [user], "test", (t) => ({ title: t("notifications.testTitle"), body: t("notifications.testBody") }), { link: "/espace/notifications" });
  return ok({ done: true });
}
