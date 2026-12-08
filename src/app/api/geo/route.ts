import { ok } from "@/lib/api";
import { loadGeo } from "@/lib/booking";

/** Wilayas, daïras et communes */
export async function GET() {
  return ok(await loadGeo());
}
