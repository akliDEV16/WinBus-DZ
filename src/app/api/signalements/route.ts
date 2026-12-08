import { z } from "zod";
import { getDb } from "@/lib/db";
import { fail, ok, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { recentReports } from "@/lib/data";
import { createReport } from "@/lib/reports";
import { rateLimit } from "@/lib/rate-limit";

/** Fil des signalements récents (public) */
export async function GET(request: Request) {
  const lineId = new URL(request.url).searchParams.get("line") || undefined;
  return ok({ reports: await recentReports(25, lineId) });
}

const schema = z.object({
  lineId: z.string().max(60),
  stopId: z.string().max(60).optional().nullable(),
  type: z.enum(["delay", "crowded", "breakdown", "detour", "stop_blocked"]),
  delayMinutes: z.number().int().min(1).max(60).optional().nullable(),
  note: z.string().max(280).optional().nullable(),
  lat: z.number().min(-90).max(90).optional().nullable(),
  lng: z.number().min(-180).max(180).optional().nullable(),
  source: z.enum(["app", "voice"]).optional(),
});

/** Nouveau signalement (voyageur connecté et validé) — 5 signalements / 10 min maximum */
export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return fail(401, "unauthorized");
  if (!rateLimit(`report:${user.id}`, 5, 10 * 60_000)) return fail(429, "rate_limited");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const db = await getDb();
  const result = await createReport(db, user, body);
  if ("error" in result) return fail(404, result.error ?? "unknown_line");
  return ok({ id: result.report.id, geoVerified: result.geoVerified });
}
