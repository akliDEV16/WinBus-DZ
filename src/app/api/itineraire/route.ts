import { z } from "zod";
import { fail, ok, readJson } from "@/lib/api";
import { liveSnapshot } from "@/lib/data";
import { planRoute } from "@/lib/network";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const place = z.union([
  z.object({ kind: z.literal("stop"), stopId: z.string().max(60) }),
  z.object({ kind: z.literal("point"), lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }),
]);
const schema = z.object({ from: place, to: place });

/** Recherche d'itinéraire (Dijkstra) */
export async function POST(request: Request) {
  if (!rateLimit(`route:${clientIp(request)}`, 60, 60_000)) return fail(429, "too_many_requests");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const snap = await liveSnapshot();
  const route = planRoute(snap.network, body.from, body.to, snap.delays, snap.now);
  return ok({ now: snap.now, route });
}
