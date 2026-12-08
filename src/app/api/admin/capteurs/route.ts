import { z } from "zod";
import { getDb } from "@/lib/db";
import { sensors } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { liveSnapshot } from "@/lib/data";
import { hashToken, newSensorToken } from "@/lib/sensors";

const schema = z.object({ name: z.string().trim().min(3).max(80), stopId: z.string().max(60) });

/** Déclarer un nouveau capteur : le jeton n'est affiché qu'une seule fois */
export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail(403, "forbidden");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const { network } = await liveSnapshot();
  if (!network.stops.some((s) => s.id === body.stopId)) return fail(400, "invalid_input");
  const token = newSensorToken();
  const db = await getDb();
  const [row] = await db.insert(sensors).values({ name: body.name, stopId: body.stopId, tokenHash: hashToken(token), createdAt: Date.now() }).returning({ id: sensors.id });
  return ok({ id: row.id, token });
}
