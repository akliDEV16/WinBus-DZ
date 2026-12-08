import { z } from "zod";
import { getDb } from "@/lib/db";
import { communes, routes } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { inArray } from "drizzle-orm";

const routeSchema = z.object({
  code: z.string().trim().min(2).max(12),
  originCommuneId: z.number().int().positive(),
  destCommuneId: z.number().int().positive(),
  priceDa: z.number().int().min(10).max(20000),
  durationMin: z.number().int().min(5).max(1800),
  seats: z.number().int().min(1).max(100),
  departures: z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)).min(1).max(48),
  via: z.array(z.string().trim().min(1).max(40)).max(12),
});

/** Créer un trajet : local si les deux communes sont dans la même wilaya, sinon interwilayas */
export async function POST(request: Request) {
  if (!(await requireAdmin())) return fail(403, "forbidden");
  const body = await readJson(request, routeSchema);
  if (!body || body.originCommuneId === body.destCommuneId) return fail(400, "invalid_input");
  const db = await getDb();
  const ends = await db.select().from(communes).where(inArray(communes.id, [body.originCommuneId, body.destCommuneId]));
  if (ends.length !== 2) return fail(400, "invalid_input");
  const kind = ends[0].wilayaId === ends[1].wilayaId ? "local" : "interwilaya";
  const [row] = await db
    .insert(routes)
    .values({ ...body, kind, via: JSON.stringify(body.via), departures: JSON.stringify([...new Set(body.departures)].sort()), createdAt: Date.now() })
    .returning({ id: routes.id });
  return ok({ id: row.id, kind });
}
