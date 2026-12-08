import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { sensors } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { hashToken, recordPassage } from "@/lib/sensors";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({ lineId: z.string().min(1).max(60), tag: z.string().max(40).optional() });

/**
 * Appelé par le capteur ESP32 installé en gare :
 *   POST /api/capteurs/passage   Authorization: Bearer <jeton du capteur>
 *   { "lineId": "u", "tag": "04A1B2C3" }
 */
export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!token) return fail(401, "unauthorized");
  const db = await getDb();
  const sensor = await db.query.sensors.findFirst({ where: eq(sensors.tokenHash, hashToken(token)) });
  if (!sensor) return fail(401, "unauthorized");
  if (!rateLimit(`sensor:${sensor.id}`, 30, 60_000)) return fail(429, "too_many_requests");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const result = await recordPassage(db, sensor, { lineId: body.lineId, busTag: body.tag });
  if ("error" in result) return fail(404, result.error ?? "unknown_line");
  return ok({ done: true, delayMinutes: result.delay });
}
