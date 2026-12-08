import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { checkCode } from "@/lib/otp";
import { codeSchema, emailSchema } from "@/lib/auth-mail";
import { startSession } from "@/lib/auth";
import { notifyAdmins } from "@/lib/notify";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({ email: emailSchema, code: codeSchema });

/** Vérification de l'e-mail : le compte passe « en attente de validation » par l'admin */
export async function POST(request: Request) {
  if (!rateLimit(`verify:${clientIp(request)}`, 20, 10 * 60_000)) return fail(429, "too_many_requests");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_code");
  const db = await getDb();
  const user = await db.query.users.findFirst({ where: eq(users.email, body.email) });
  if (!user) return fail(400, "invalid_code");
  if (user.status !== "email_pending") return ok({ next: user.status === "active" ? "login" : "pending" });

  const result = await checkCode(db, body.email, "verify", body.code);
  if (result === "invalid") return fail(400, "invalid_code");
  if (result === "expired") return fail(400, "expired_code");
  if (result === "too_many") return fail(400, "too_many_attempts");

  await startSession({ uid: user.id, role: "user", mfa: false });
  // Voyageur : accès direct. Chauffeur : validation obligatoire par l'administrateur.
  if (!user.wantsDriver) {
    await db.update(users).set({ status: "active" }).where(eq(users.id, user.id));
    return ok({ next: "space" });
  }
  await db.update(users).set({ status: "pending" }).where(eq(users.id, user.id));
  await notifyAdmins(
    db,
    "new_user",
    (t) => ({ title: t("notif.newUserTitle"), body: t("notif.newDriverBody", { name: user.name }) }),
    { link: "/console/utilisateurs", email: true },
  );
  return ok({ next: "pending" });
}
