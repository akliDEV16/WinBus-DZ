import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { reports } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { invalidateSnapshot } from "@/lib/data";

const schema = z.object({ hidden: z.boolean() });

/** Masquer (faux signalement) ou rétablir un signalement */
export async function POST(request: Request, ctx: RouteContext<"/api/admin/signalements/[id]">) {
  const admin = await requireAdmin();
  if (!admin) return fail(403, "forbidden");
  const id = Number((await ctx.params).id);
  const body = await readJson(request, schema);
  if (!body || !Number.isInteger(id)) return fail(400, "invalid_input");
  const db = await getDb();
  await db.update(reports).set({ hidden: body.hidden }).where(eq(reports.id, id));
  invalidateSnapshot();
  return ok({ done: true });
}
