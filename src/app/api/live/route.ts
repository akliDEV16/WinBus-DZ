import { ok } from "@/lib/api";
import { liveSnapshot } from "@/lib/data";

/** État en direct : position des bus et état de chaque ligne */
export async function GET() {
  const snap = await liveSnapshot();
  return ok({ now: snap.now, buses: snap.buses, states: snap.states });
}
