import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { lines, stops } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { invalidateSnapshot } from "@/lib/data";

const schema = z.object({
  code: z.string().trim().min(1).max(4),
  name: z.string().trim().min(3).max(80),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  stopIds: z.array(z.string().max(60)).min(2).max(40),
  headwayMin: z.number().int().min(3).max(120),
  speedKmh: z.number().min(5).max(80),
  firstDeparture: z.number().int().min(0).max(1439),
  lastDeparture: z.number().int().min(0).max(1439),
  active: z.boolean(),
});

/** Créer ou modifier une ligne (l'identifiant « nouvelle » crée une ligne) */
export async function PUT(request: Request, ctx: RouteContext<"/api/admin/lignes/[id]">) {
  const admin = await requireAdmin();
  if (!admin) return fail(403, "forbidden");
  const { id } = await ctx.params;
  const body = await readJson(request, schema);
  if (!body || body.lastDeparture <= body.firstDeparture) return fail(400, "invalid_input");
  const db = await getDb();
  const known = new Set((await db.select({ id: stops.id }).from(stops)).map((s) => s.id));
  if (!body.stopIds.every((s) => known.has(s)) || new Set(body.stopIds).size !== body.stopIds.length) return fail(400, "invalid_input");
  const values = { ...body, stopIds: JSON.stringify(body.stopIds) };
  if (id === "nouvelle") {
    const newId = `l-${Date.now().toString(36)}`;
    await db.insert(lines).values({ id: newId, ...values, createdAt: Date.now() });
    invalidateSnapshot();
    return ok({ id: newId });
  }
  const existing = await db.query.lines.findFirst({ where: eq(lines.id, id) });
  if (!existing) return fail(404, "not_found");
  await db.update(lines).set(values).where(eq(lines.id, id));
  invalidateSnapshot();
  return ok({ id });
}
