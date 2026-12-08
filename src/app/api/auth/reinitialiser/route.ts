import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { checkCode } from "@/lib/otp";
import { codeSchema, emailSchema, passwordSchema } from "@/lib/auth-mail";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({ email: emailSchema, code: codeSchema, password: z.string(), confirm: z.string() });

export async function POST(request: Request) {
  if (!rateLimit(`reset:${clientIp(request)}`, 15, 10 * 60_000)) return fail(429, "too_many_requests");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  if (!passwordSchema.safeParse(body.password).success) return fail(400, "weak_password");
  if (body.password !== body.confirm) return fail(400, "password_mismatch");
  const db = await getDb();
  const user = await db.query.users.findFirst({ where: eq(users.email, body.email) });
  if (!user || user.role === "admin") return fail(400, "invalid_code");
  const result = await checkCode(db, body.email, "reset", body.code);
  if (result === "invalid") return fail(400, "invalid_code");
  if (result === "expired") return fail(400, "expired_code");
  if (result === "too_many") return fail(400, "too_many_attempts");
  await db.update(users).set({ passwordHash: await bcrypt.hash(body.password, 10) }).where(eq(users.id, user.id));
  return ok({ done: true });
}
