import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { sensors } from "@/lib/db/schema";
import { fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/admin/capteurs/[id]">) {
  const admin = await requireAdmin();
  if (!admin) return fail(403, "forbidden");
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return fail(400, "invalid_input");
  const db = await getDb();
  await db.delete(sensors).where(eq(sensors.id, id));
  return ok({ done: true });
}
