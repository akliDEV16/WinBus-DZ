import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { sendDecisionEmail } from "@/lib/auth-mail";
import { notifyUsers } from "@/lib/notify";
import { liveSnapshot } from "@/lib/data";

const schema = z.object({
  action: z.enum(["accept", "accept_driver", "refuse", "suspend", "reactivate", "make_driver", "make_user"]),
  reason: z.string().trim().max(300).optional(),
  lineId: z.string().max(60).optional(),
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
  const { network } = await liveSnapshot();
  const line = body.lineId ? network.lines.find((l) => l.id === body.lineId) : null;
  if ((body.action === "accept_driver" || body.action === "make_driver") && !line) return fail(400, "unknown_line");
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
      await db.update(users).set({ status: "active", role: "driver", assignedLineId: line!.id, wantsDriver: false, refusalReason: null }).where(eq(users.id, id));
      if (!user.demo) await sendDecisionEmail(user.email, user.name, user.locale, "accepted_driver", { line: `${line!.code} · ${line!.name}` });
      await notifyUsers(db, [user], "accepted", (t) => ({ title: t("notif.acceptedTitle"), body: t("emails.acceptedDriverText", { name: user.name, line: `${line!.code}` }) }), { link: "/espace/chauffeur" });
      break;
    case "make_user":
      await db.update(users).set({ role: "user", assignedLineId: null }).where(eq(users.id, id));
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
