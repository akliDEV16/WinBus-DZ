import { fail, ok } from "@/lib/api";
import { searchTrips } from "@/lib/booking";
import { clientIp, rateLimit } from "@/lib/rate-limit";

/** Recherche automatique des trajets entre deux communes à une date */
export async function GET(request: Request) {
  if (!rateLimit(`search:${clientIp(request)}`, 60, 60_000)) return fail(429, "too_many_requests");
  const p = new URL(request.url).searchParams;
  const from = Number(p.get("from"));
  const to = Number(p.get("to"));
  const seats = Math.min(10, Math.max(1, Number(p.get("seats")) || 1));
  const date = p.get("date") ?? "";
  if (!Number.isInteger(from) || !Number.isInteger(to) || from === to || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail(400, "invalid_input");
  return ok({ offers: await searchTrips({ fromCommuneId: from, toCommuneId: to, date, seats }) });
}
