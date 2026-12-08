import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { driverAssignments, routes, users } from "@/lib/db/schema";
import { assignRoute } from "@/lib/booking";
import { fail, ok, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { sendDecisionEmail } from "@/lib/auth-mail";
import { notifyUsers } from "@/lib/notify";

const schema = z.object({
  action: z.enum(["accept", "accept_driver", "refuse", "suspend", "reactivate", "make_driver", "make_user", "assign"]),
  reason: z.string().trim().max(300).optional(),
  routeId: z.number().int().positive().optional(),
});

/** Décision de l'administrateur sur un compte (avec e-mail automatique à l'utilisateur) */
export async function POST(request: Request, ctx: RouteContext<"/api/admin/utilisateurs/[id]">) {
  const admin = await requireAdmin();
  if (!admin) return fail(403, "forbidden");
  const id = Number((await ctx.params).id);
  const body = await readJson(request, schema);
  if (!body || !Number.isInteger(id)) return fail(400, "invalid_input");
  const db = await getDb();
  const user = await db.query.users.findFirst({ where: eq(users.id, id) });
  if (!user || user.role === "admin") return fail(404, "not_found");
  const route = body.routeId ? await db.query.routes.findFirst({ where: eq(routes.id, body.routeId) }) : null;
  if ((body.action === "accept_driver" || body.action === "make_driver" || body.action === "assign") && !route) return fail(400, "unknown_line");
  const line = route ? { code: route.code, name: route.code } : null;
  if ((body.action === "refuse" || body.action === "suspend") && !body.reason) return fail(400, "invalid_input");

  switch (body.action) {
    case "accept":
    case "reactivate":
      await db.update(users).set({ status: "active", refusalReason: null }).where(eq(users.id, id));
      if (!user.demo) await sendDecisionEmail(user.email, user.name, user.locale, "accepted");
      await notifyUsers(db, [user], "accepted", (t) => ({ title: t("notif.acceptedTitle"), body: t("notif.acceptedBody") }), { link: "/espace" });
      break;
    case "accept_driver":
    case "make_driver":
      await db.update(users).set({ status: "active", role: "driver", wantsDriver: false, refusalReason: null }).where(eq(users.id, id));
      // Une seule ligne active par chauffeur (l'ancienne affectation est désactivée)
      await assignRoute(id, route!.id, admin.id);
      if (!user.demo) await sendDecisionEmail(user.email, user.name, user.locale, "accepted_driver", { line: line!.code });
      await notifyUsers(db, [user], "accepted", (t) => ({ title: t("notif.acceptedTitle"), body: t("emails.acceptedDriverText", { name: user.name, line: `${line!.code}` }) }), { link: "/espace/chauffeur" });
      break;
    case "assign":
      if (user.role !== "driver") return fail(400, "not_driver");
      await assignRoute(id, route!.id, admin.id);
      await notifyUsers(db, [user], "assignment", (t) => ({ title: t("notif.acceptedTitle"), body: t("emails.acceptedDriverText", { name: user.name, line: route!.code }) }), { link: "/espace/chauffeur" });
      break;
    case "make_user":
      await db.update(users).set({ role: "user", assignedLineId: null }).where(eq(users.id, id));
      await db.update(driverAssignments).set({ active: false }).where(eq(driverAssignments.driverId, id));
      break;
    case "refuse":
      await db.update(users).set({ status: "refused", refusalReason: body.reason }).where(eq(users.id, id));
      if (!user.demo) await sendDecisionEmail(user.email, user.name, user.locale, "refused", { reason: body.reason });
      break;
    case "suspend":
      await db.update(users).set({ status: "suspended", refusalReason: body.reason }).where(eq(users.id, id));
      if (!user.demo) await sendDecisionEmail(user.email, user.name, user.locale, "suspended", { reason: body.reason });
      break;
  }
  return ok({ done: true });
}
