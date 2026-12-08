import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { pushSubscriptions } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import { pushConfigured } from "@/lib/push";

const schema = z.object({ endpoint: z.string().url().max(1000), keys: z.object({ p256dh: z.string().max(300), auth: z.string().max(100) }) });

/** Enregistre l'abonnement push de ce téléphone */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return fail(401, "unauthorized");
  if (!pushConfigured()) return fail(503, "server");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const db = await getDb();
  const values = { userId: user.id, endpoint: body.endpoint, p256dh: body.keys.p256dh, auth: body.keys.auth, createdAt: Date.now() };
  await db.insert(pushSubscriptions).values(values).onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: values });
  return ok({ done: true });
}

export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user) return fail(401, "unauthorized");
  const endpoint = new URL(request.url).searchParams.get("endpoint");
  if (!endpoint) return fail(400, "invalid_input");
  const db = await getDb();
  await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint));
  return ok({ done: true });
}
