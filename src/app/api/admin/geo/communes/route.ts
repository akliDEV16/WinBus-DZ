import { z } from "zod";
import { getDb } from "@/lib/db";
import { communes } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";

const schema = z.object({ wilayaId: z.number().int().positive(), dairaId: z.number().int().positive().nullable(), name: z.string().trim().min(2).max(60) });

export async function POST(request: Request) {
  if (!(await requireAdmin())) return fail(403, "forbidden");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const db = await getDb();
  const inserted = await db.insert(communes).values(body).onConflictDoNothing().returning({ id: communes.id });
  if (!inserted.length) return fail(409, "invalid_input");
  return ok({ id: inserted[0].id });
}
