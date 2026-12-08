import { z } from "zod";
import { getDb } from "@/lib/db";
import { liveBuses } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireDriver } from "@/lib/driver";
import { invalidateSnapshot, liveSnapshot } from "@/lib/data";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  lineId: z.string().max(60),
  direction: z.union([z.literal(0), z.literal(1)]),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  speedKmh: z.number().min(0).max(200).nullable().optional(),
  accuracy: z.number().min(0).max(100000).nullable().optional(),
  crowded: z.boolean().optional(),
});

/** Le téléphone du chauffeur envoie la position du bus (toutes les 5 secondes environ) */
export async function POST(request: Request) {
  const auth = await requireDriver();
  if (!auth.ok) return fail(auth.status, auth.error);
  if (!rateLimit(`gps:${auth.user.id}`, 40, 60_000)) return fail(429, "too_many_requests");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const lineId = auth.user.assignedLineId ?? body.lineId;
  const { network } = await liveSnapshot();
  if (!network.lines.some((l) => l.id === lineId)) return fail(404, "unknown_line");
  const db = await getDb();
  const values = {
    lineId,
    direction: body.direction,
    lat: body.lat,
    lng: body.lng,
    speedKmh: body.speedKmh ?? null,
    accuracy: body.accuracy ?? null,
    crowded: Boolean(body.crowded),
    active: true,
    updatedAt: Date.now(),
  };
  await db.insert(liveBuses).values({ driverId: auth.user.id, ...values }).onConflictDoUpdate({ target: liveBuses.driverId, set: values });
  invalidateSnapshot();
  return ok({ done: true, lineId });
}
