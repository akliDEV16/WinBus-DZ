import { z } from "zod";
import { getDb } from "@/lib/db";
import { routeReviews } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { reservationDetails } from "@/lib/booking";

const schema = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().min(3).max(500) });

/** Avis sur le trajet : uniquement après le voyage (billet utilisé ou départ passé), un seul par réservation */
export async function POST(request: Request, ctx: RouteContext<"/api/reservations/[id]/avis">) {
  const user = await requireUser();
  if (!user) return fail(401, "unauthorized");
  const id = Number((await ctx.params).id);
  const body = await readJson(request, schema);
  if (!body || !Number.isInteger(id)) return fail(400, "invalid_input");
  const d = await reservationDetails({ reservationId: id });
  if (!d || d.userId !== user.id || d.status !== "confirmed") return fail(404, "not_found");
  if (d.ticketStatus !== "used" && d.departAt > Date.now()) return fail(409, "too_early");
  const db = await getDb();
  const inserted = await db
    .insert(routeReviews)
    .values({ routeId: d.routeId, userId: user.id, reservationId: id, rating: body.rating, comment: body.comment, createdAt: Date.now() })
    .onConflictDoNothing()
    .returning({ id: routeReviews.id });
  if (!inserted.length) return fail(409, "already_reviewed");
  return ok({ done: true });
}
