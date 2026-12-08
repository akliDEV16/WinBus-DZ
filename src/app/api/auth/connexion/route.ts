import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { createCode } from "@/lib/otp";
import { emailSchema, sendCodeEmail } from "@/lib/auth-mail";
import { startSession } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({ email: emailSchema, password: z.string().min(1).max(100) });
// Empreinte factice : même temps de réponse, que le compte existe ou non
const DUMMY_HASH = bcrypt.hashSync("winbus-dummy-password", 10);

/** Connexion des voyageurs et chauffeurs (les administrateurs passent par leur entrée secrète) */
export async function POST(request: Request) {
  if (!rateLimit(`login:${clientIp(request)}`, 12, 10 * 60_000)) return fail(429, "too_many_requests");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_credentials");
  const db = await getDb();
  const user = await db.query.users.findFirst({ where: eq(users.email, body.email) });
  const valid = user ? await bcrypt.compare(body.password, user.passwordHash) : await bcrypt.compare(body.password, DUMMY_HASH);
  if (!user || !valid || user.role === "admin") return fail(401, "invalid_credentials");

  if (user.status === "email_pending") {
    const code = await createCode(db, user.email, "verify");
    const { demoCode } = await sendCodeEmail(user.email, user.name, user.locale, "verify", code);
    return ok({ next: "verify", email: user.email, demoCode });
  }
  if (user.status === "refused") return fail(403, "refused", { reason: user.refusalReason ?? "" });
  if (user.status === "suspended") return fail(403, "suspended", { reason: user.refusalReason ?? "" });

  await startSession({ uid: user.id, role: "user", mfa: false });
  return ok({ next: user.status === "pending" ? "pending" : user.role === "driver" ? "driver" : "space" });
}
