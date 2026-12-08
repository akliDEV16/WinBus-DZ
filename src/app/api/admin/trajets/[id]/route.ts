import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { routes } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";

const schema = z.object({
  active: z.boolean().optional(),
  priceDa: z.number().int().min(10).max(20000).optional(),
  seats: z.number().int().min(1).max(100).optional(),
  departures: z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)).min(1).max(48).optional(),
});

/** Modifier un trajet (activer / désactiver, prix, places, horaires) */
export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/trajets/[id]">) {
  if (!(await requireAdmin())) return fail(403, "forbidden");
  const id = Number((await ctx.params).id);
  const body = await readJson(request, schema);
  if (!body || !Number.isInteger(id)) return fail(400, "invalid_input");
  const db = await getDb();
  await db
    .update(routes)
    .set({ ...body, departures: body.departures ? JSON.stringify([...new Set(body.departures)].sort()) : undefined })
    .where(eq(routes.id, id));
  return ok({ done: true });
}
