import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { communes, dairas, wilayas } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { communesInUse } from "@/lib/admin-geo";

const schema = z.object({ nameFr: z.string().trim().min(2).max(60), nameAr: z.string().trim().min(2).max(60) });

export async function PUT(request: Request, ctx: RouteContext<"/api/admin/geo/wilayas/[id]">) {
  if (!(await requireAdmin())) return fail(403, "forbidden");
  const id = Number((await ctx.params).id);
  const body = await readJson(request, schema);
  if (!body || !Number.isInteger(id)) return fail(400, "invalid_input");
  const db = await getDb();
  await db.update(wilayas).set(body).where(eq(wilayas.id, id));
  return ok({ done: true });
}

/** Supprimer une wilaya (refusé si une de ses communes est utilisée par un trajet) */
export async function DELETE(_request: Request, ctx: RouteContext<"/api/admin/geo/wilayas/[id]">) {
  if (!(await requireAdmin())) return fail(403, "forbidden");
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return fail(400, "invalid_input");
  const db = await getDb();
  const ids = (await db.select({ id: communes.id }).from(communes).where(eq(communes.wilayaId, id))).map((c) => c.id);
  if (await communesInUse(db, ids)) return fail(409, "in_use");
  await db.delete(communes).where(eq(communes.wilayaId, id));
  await db.delete(dairas).where(eq(dairas.wilayaId, id));
  await db.delete(wilayas).where(eq(wilayas.id, id));
  return ok({ done: true });
}
