import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import { passwordSchema } from "@/lib/auth-mail";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({ current: z.string().min(1).max(100), password: z.string(), confirm: z.string() });

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return fail(401, "unauthorized");
  if (!rateLimit(`pwd:${user.id}`, 6, 10 * 60_000)) return fail(429, "too_many_requests");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  if (!(await bcrypt.compare(body.current, user.passwordHash))) return fail(400, "wrong_password");
  if (!passwordSchema.safeParse(body.password).success) return fail(400, "weak_password");
  if (body.password !== body.confirm) return fail(400, "password_mismatch");
  const db = await getDb();
  await db.update(users).set({ passwordHash: await bcrypt.hash(body.password, 10) }).where(eq(users.id, user.id));
  return ok({ done: true });
}
