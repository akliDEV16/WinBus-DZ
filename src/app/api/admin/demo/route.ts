import { getDb } from "@/lib/db";
import { regenerateDemoData } from "@/lib/db/seed";
import { fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { invalidateSnapshot } from "@/lib/data";

/** Régénère les données de démonstration (avant une présentation au jury) */
export async function POST() {
  const admin = await requireAdmin();
  if (!admin) return fail(403, "forbidden");
  const db = await getDb();
  await regenerateDemoData(db);
  invalidateSnapshot();
  return ok({ done: true });
}
