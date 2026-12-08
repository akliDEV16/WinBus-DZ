import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { confirmations, reports, users } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { invalidateSnapshot, liveSnapshot } from "@/lib/data";
import { notifyUsers, onceOnly } from "@/lib/notify";

const schema = z.object({ agree: z.boolean() });

/**
 * Confirmer ou contester le signalement d'un autre voyageur.
 * Le score de confiance de l'auteur monte (+0,05) ou baisse (−0,1) : les signalements
 * fiables pèsent plus dans le calcul des retards, les faux finissent par ne plus compter.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/signalements/[id]/vote">) {
  const user = await requireUser();
  if (!user) return fail(401, "unauthorized");
  const body = await readJson(request, schema);
  const id = Number((await ctx.params).id);
  if (!body || !Number.isInteger(id)) return fail(400, "invalid_input");
  const db = await getDb();
  const report = await db.query.reports.findFirst({ where: eq(reports.id, id) });
  if (!report || report.hidden) return fail(404, "not_found");
  if (report.userId === user.id) return fail(400, "own_report");
  const inserted = await db
    .insert(confirmations)
    .values({ reportId: id, userId: user.id, agree: body.agree, createdAt: Date.now() })
    .onConflictDoNothing()
    .returning({ id: confirmations.id });
  if (!inserted.length) return fail(409, "already_voted");

  if (report.userId) {
    const author = await db.query.users.findFirst({ where: eq(users.id, report.userId) });
    if (author) {
      const trust = Math.min(3, Math.max(0.2, author.trust + (body.agree ? 0.05 : -0.1)));
      await db.update(users).set({ trust }).where(eq(users.id, author.id));
      if (body.agree && !author.demo && (await onceOnly(db, `confirmed:${id}`))) {
        const { network } = await liveSnapshot();
        const code = network.lines.find((l) => l.id === report.lineId)?.code ?? report.lineId;
        await notifyUsers(db, [author], "confirmed", (t) => ({ title: t("notif.confirmedTitle"), body: t("notif.confirmedBody", { code }) }), { link: "/espace/signaler" });
      }
    }
  }
  invalidateSnapshot();
  return ok({ done: true });
}
