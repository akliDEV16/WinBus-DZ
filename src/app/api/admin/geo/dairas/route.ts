import { z } from "zod";
import { getDb } from "@/lib/db";
import { dairas } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";

const schema = z.object({ wilayaId: z.number().int().positive(), name: z.string().trim().min(2).max(60) });

export async function POST(request: Request) {
  if (!(await requireAdmin())) return fail(403, "forbidden");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const db = await getDb();
  const inserted = await db.insert(dairas).values(body).onConflictDoNothing().returning({ id: dairas.id });
  if (!inserted.length) return fail(409, "invalid_input");
  return ok({ id: inserted[0].id });
}
