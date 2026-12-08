import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { fail, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { notifyAdmins } from "@/lib/notify";

/** Un voyageur demande à devenir chauffeur (l'admin valide et attribue une ligne) */
export async function POST() {
  const user = await requireUser();
  if (!user) return fail(401, "unauthorized");
  if (user.role !== "user" || user.wantsDriver) return ok({ done: true });
  const db = await getDb();
  await db.update(users).set({ wantsDriver: true }).where(eq(users.id, user.id));
  await notifyAdmins(db, "driver_request", (t) => ({ title: t("notif.newUserTitle"), body: t("notif.newDriverBody", { name: user.name }) }), { link: "/console/utilisateurs" });
  return ok({ done: true });
}
