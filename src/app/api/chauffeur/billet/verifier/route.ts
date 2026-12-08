import { z } from "zod";
import { fail, ok, readJson } from "@/lib/api";
import { requireDriver } from "@/lib/driver";
import { checkTicket } from "@/lib/booking";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({ payload: z.string().min(3).max(200) });

/** Étape 1 : lecture du QR et vérification (aucune modification) */
export async function POST(request: Request) {
  const auth = await requireDriver();
  if (!auth.ok) return fail(auth.status, auth.error);
  if (!rateLimit(`scan:${auth.user.id}`, 120, 60_000)) return fail(429, "too_many_requests");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  return ok(await checkTicket(auth.user.id, body.payload));
}
