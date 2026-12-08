import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { liveBuses } from "@/lib/db/schema";
import { fail, ok } from "@/lib/api";
import { requireDriver } from "@/lib/driver";
import { invalidateSnapshot } from "@/lib/data";

/** Fin de service : le bus disparaît de la carte */
export async function POST() {
  const auth = await requireDriver();
  if (!auth.ok) return fail(auth.status, auth.error);
  const db = await getDb();
  await db.update(liveBuses).set({ active: false }).where(eq(liveBuses.driverId, auth.user.id));
  invalidateSnapshot();
  return ok({ done: true });
}
