import { z } from "zod";
import { getDb } from "@/lib/db";
import { wilayas } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";

const schema = z.object({ id: z.number().int().min(1).max(200), nameFr: z.string().trim().min(2).max(60), nameAr: z.string().trim().min(2).max(60) });

/** Ajouter une wilaya (ex. création de nouvelles wilayas) */
export async function POST(request: Request) {
  if (!(await requireAdmin())) return fail(403, "forbidden");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const db = await getDb();
  const inserted = await db.insert(wilayas).values(body).onConflictDoNothing().returning({ id: wilayas.id });
  if (!inserted.length) return fail(409, "invalid_input");
  return ok({ id: body.id });
}
