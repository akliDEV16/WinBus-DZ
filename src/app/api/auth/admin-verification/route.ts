import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { checkCode } from "@/lib/otp";
import { codeSchema, emailSchema } from "@/lib/auth-mail";
import { startSession } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({ email: emailSchema, code: codeSchema });

/** Étape 2 de la connexion admin : code reçu par e-mail */
export async function POST(request: Request) {
  if (!rateLimit(`admin2fa:${clientIp(request)}`, 10, 15 * 60_000)) return fail(429, "too_many_requests");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_code");
  const db = await getDb();
  const user = await db.query.users.findFirst({ where: eq(users.email, body.email) });
  if (!user || user.role !== "admin") return fail(400, "invalid_code");
  const result = await checkCode(db, body.email, "admin2fa", body.code);
  if (result === "invalid") return fail(400, "invalid_code");
  if (result === "expired") return fail(400, "expired_code");
  if (result === "too_many") return fail(400, "too_many_attempts");
  await startSession({ uid: user.id, role: "admin", mfa: true });
  return ok({ done: true });
}
