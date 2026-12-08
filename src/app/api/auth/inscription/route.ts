import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { createCode } from "@/lib/otp";
import { emailSchema, passwordSchema, sendCodeEmail } from "@/lib/auth-mail";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { safeLocale } from "@/lib/i18n-server";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailSchema,
  password: z.string(),
  confirm: z.string(),
  homeStopId: z.string().max(60).optional().nullable(),
  wantsDriver: z.boolean().optional(),
  locale: z.string().optional(),
  // Consentement explicite exigé par la loi 18-07 (modifiée par la loi 25-11)
  consent: z.literal(true),
});

/** Inscription : crée le compte puis envoie le code de vérification par e-mail */
export async function POST(request: Request) {
  if (!rateLimit(`signup:${clientIp(request)}`, 8, 10 * 60_000)) return fail(429, "too_many_requests");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  if (!passwordSchema.safeParse(body.password).success) return fail(400, "weak_password");
  if (body.password !== body.confirm) return fail(400, "password_mismatch");

  const db = await getDb();
  const existing = await db.query.users.findFirst({ where: eq(users.email, body.email) });
  if (existing && existing.status !== "email_pending") return fail(409, "email_taken");

  const locale = safeLocale(body.locale);
  const values = {
    name: body.name,
    email: body.email,
    passwordHash: await bcrypt.hash(body.password, 10),
    homeStopId: body.homeStopId || null,
    wantsDriver: Boolean(body.wantsDriver),
    locale,
    status: "email_pending" as const,
    consentAt: Date.now(),
    createdAt: Date.now(),
  };
  if (existing) await db.update(users).set(values).where(eq(users.id, existing.id));
  else await db.insert(users).values(values);

  const code = await createCode(db, body.email, "verify");
  const { demoCode } = await sendCodeEmail(body.email, body.name, locale, "verify", code);
  return ok({ next: "verify", email: body.email, demoCode });
}
