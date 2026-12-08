import { fail, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { liveCarPosition, reservationDetails } from "@/lib/booking";

/** Où est mon car ? Position GPS du chauffeur affecté au trajet (réservé au titulaire du billet) */
export async function GET(_request: Request, ctx: RouteContext<"/api/reservations/[id]/position">) {
  const user = await requireUser();
  if (!user) return fail(401, "unauthorized");
  const id = Number((await ctx.params).id);
  const d = Number.isInteger(id) ? await reservationDetails({ reservationId: id }) : null;
  if (!d || d.userId !== user.id) return fail(404, "not_found");
  return ok({ position: await liveCarPosition(d.routeId) });
}
