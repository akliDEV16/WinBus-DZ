import { ok } from "@/lib/api";
import { liveSnapshot } from "@/lib/data";

/** Profils de retard appris pour chaque ligne */
export async function GET() {
  const snap = await liveSnapshot();
  return ok({ now: snap.now, profiles: snap.profiles, states: snap.states });
}
