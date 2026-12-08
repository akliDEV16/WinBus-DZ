import { z } from "zod";
import { getDb } from "@/lib/db";
import { fail, ok, readJson } from "@/lib/api";
import { requireDriver } from "@/lib/driver";
import { createReport } from "@/lib/reports";

const schema = z.object({ lineId: z.string().max(60), lat: z.number().nullable().optional(), lng: z.number().nullable().optional() });

/** Le chauffeur signale une panne : les voyageurs de la ligne et l'admin sont prévenus */
export async function POST(request: Request) {
  const auth = await requireDriver();
  if (!auth.ok) return fail(auth.status, auth.error);
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const db = await getDb();
  const result = await createReport(db, auth.user, { lineId: auth.user.assignedLineId ?? body.lineId, type: "breakdown", lat: body.lat, lng: body.lng, source: "driver" });
  if ("error" in result) return fail(404, result.error ?? "unknown_line");
  return ok({ done: true });
}
