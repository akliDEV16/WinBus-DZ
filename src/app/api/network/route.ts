import { ok } from "@/lib/api";
import { liveSnapshot } from "@/lib/data";

/** Réseau public : arrêts et lignes */
export async function GET() {
  const { network } = await liveSnapshot();
  return ok(network);
}
