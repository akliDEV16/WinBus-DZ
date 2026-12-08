import { fail, ok } from "@/lib/api";
import { liveSnapshot, recentPassages } from "@/lib/data";
import { arrivalsAtStop } from "@/lib/network";

/** Prochains passages à un arrêt */
export async function GET(_request: Request, ctx: RouteContext<"/api/arrets/[id]">) {
  const { id } = await ctx.params;
  const snap = await liveSnapshot();
  const stop = snap.network.stops.find((s) => s.id === id);
  if (!stop) return fail(404, "not_found");
  const arrivals = arrivalsAtStop(snap.network, id, snap.delays, snap.buses, snap.now, 3).slice(0, 12);
  return ok({ now: snap.now, stop, arrivals, passages: await recentPassages(id) });
}
