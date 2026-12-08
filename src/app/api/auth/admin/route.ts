import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { createCode } from "@/lib/otp";
import { emailSchema, sendCodeEmail } from "@/lib/auth-mail";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({ email: emailSchema, password: z.string().min(1).max(100) });

/** Étape 1 de la connexion admin : mot de passe, puis envoi du code de double authentification */
export async function POST(request: Request) {
  if (!rateLimit(`admin:${clientIp(request)}`, 6, 15 * 60_000)) return fail(429, "too_many_requests");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_credentials");
  const db = await getDb();
  const user = await db.query.users.findFirst({ where: eq(users.email, body.email) });
  const valid = user ? await bcrypt.compare(body.password, user.passwordHash) : false;
  if (!user || !valid || user.role !== "admin" || user.status !== "active") return fail(401, "invalid_credentials");
  const code = await createCode(db, user.email, "admin2fa");
  const { demoCode } = await sendCodeEmail(user.email, user.name, user.locale, "admin2fa", code);
  return ok({ next: "2fa", demoCode });
}
