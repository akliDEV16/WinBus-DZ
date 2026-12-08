import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { sensors } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { recordPassage } from "@/lib/sensors";

const schema = z.object({ lineId: z.string().max(60), delayMinutes: z.number().int().min(0).max(45) });

/** Démonstration : simule le passage d'un bus devant le capteur avec un retard choisi */
export async function POST(request: Request, ctx: RouteContext<"/api/admin/capteurs/[id]/simuler">) {
  const admin = await requireAdmin();
  if (!admin) return fail(403, "forbidden");
  const id = Number((await ctx.params).id);
  const body = await readJson(request, schema);
  if (!body || !Number.isInteger(id)) return fail(400, "invalid_input");
  const db = await getDb();
  const sensor = await db.query.sensors.findFirst({ where: eq(sensors.id, id) });
  if (!sensor) return fail(404, "not_found");
  const result = await recordPassage(db, sensor, { lineId: body.lineId, busTag: "SIMULATION", forcedDelay: body.delayMinutes });
  if ("error" in result) return fail(400, result.error ?? "unknown_line");
  return ok({ done: true, delayMinutes: result.delay });
}
