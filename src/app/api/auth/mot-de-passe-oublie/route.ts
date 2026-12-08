import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { canResend, createCode } from "@/lib/otp";
import { emailSchema, sendCodeEmail } from "@/lib/auth-mail";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({ email: emailSchema });

/** Mot de passe oublié : envoie un code (même réponse si l'adresse n'existe pas) */
export async function POST(request: Request) {
  if (!rateLimit(`forgot:${clientIp(request)}`, 6, 10 * 60_000)) return fail(429, "too_many_requests");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const db = await getDb();
  const user = await db.query.users.findFirst({ where: eq(users.email, body.email) });
  if (!user || user.status === "email_pending" || user.role === "admin") return ok({ sent: true });
  const wait = await canResend(db, user.email, "reset");
  if (wait > 0) return fail(429, "wait_resend", { seconds: wait });
  const code = await createCode(db, user.email, "reset");
  const { demoCode } = await sendCodeEmail(user.email, user.name, user.locale, "reset", code);
  return ok({ sent: true, demoCode });
}
