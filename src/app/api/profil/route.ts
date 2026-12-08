import { eq } from "drizzle-orm";
import { z } from "zod";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { getSessionUser, publicUser } from "@/lib/auth";
import { LOCALE_COOKIE } from "@/i18n/config";
import { invalidateSnapshot } from "@/lib/data";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return fail(401, "unauthorized");
  return ok({ user: publicUser(user) });
}

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  homeStopId: z.string().max(60).nullable().optional(),
  notifyEmail: z.boolean().optional(),
  notifyPush: z.boolean().optional(),
  locale: z.enum(["fr", "en", "ar"]).optional(),
});

/** Mise à jour du profil */
export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return fail(401, "unauthorized");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const db = await getDb();
  await db.update(users).set(body).where(eq(users.id, user.id));
  if (body.locale) (await cookies()).set(LOCALE_COOKIE, body.locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  invalidateSnapshot();
  return ok({ done: true });
}
