import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { communes } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { communesInUse } from "@/lib/admin-geo";

const schema = z.object({ name: z.string().trim().min(2).max(60) });

export async function PUT(request: Request, ctx: RouteContext<"/api/admin/geo/communes/[id]">) {
  if (!(await requireAdmin())) return fail(403, "forbidden");
  const id = Number((await ctx.params).id);
  const body = await readJson(request, schema);
  if (!body || !Number.isInteger(id)) return fail(400, "invalid_input");
  const db = await getDb();
  await db.update(communes).set(body).where(eq(communes.id, id));
  return ok({ done: true });
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/admin/geo/communes/[id]">) {
  if (!(await requireAdmin())) return fail(403, "forbidden");
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return fail(400, "invalid_input");
  const db = await getDb();
  if (await communesInUse(db, [id])) return fail(409, "in_use");
  await db.delete(communes).where(eq(communes.id, id));
  return ok({ done: true });
}
