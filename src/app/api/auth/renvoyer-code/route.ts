import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { canResend, createCode } from "@/lib/otp";
import { emailSchema, sendCodeEmail } from "@/lib/auth-mail";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({ email: emailSchema, purpose: z.enum(["verify", "reset", "admin2fa"]) });

/** Renvoyer un code (une fois par minute au maximum) */
export async function POST(request: Request) {
  if (!rateLimit(`resend:${clientIp(request)}`, 10, 10 * 60_000)) return fail(429, "too_many_requests");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const db = await getDb();
  const user = await db.query.users.findFirst({ where: eq(users.email, body.email) });
  const allowed =
    user &&
    ((body.purpose === "verify" && user.status === "email_pending") ||
      (body.purpose === "reset" && user.status !== "email_pending") ||
      (body.purpose === "admin2fa" && user.role === "admin"));
  // Réponse identique si le compte n'existe pas (on ne révèle pas quels e-mails sont inscrits)
  if (!user || !allowed) return ok({ sent: true });
  const wait = await canResend(db, body.email, body.purpose);
  if (wait > 0) return fail(429, "wait_resend", { seconds: wait });
  const code = await createCode(db, body.email, body.purpose);
  const { demoCode } = await sendCodeEmail(user.email, user.name, user.locale, body.purpose, code);
  return ok({ sent: true, demoCode });
}
