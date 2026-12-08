import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { reviews, users } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { notifyUsers } from "@/lib/notify";

const schema = z.object({ status: z.enum(["approved", "rejected"]) });

/** Publier ou rejeter un avis */
export async function POST(request: Request, ctx: RouteContext<"/api/admin/avis/[id]">) {
  const admin = await requireAdmin();
  if (!admin) return fail(403, "forbidden");
  const id = Number((await ctx.params).id);
  const body = await readJson(request, schema);
  if (!body || !Number.isInteger(id)) return fail(400, "invalid_input");
  const db = await getDb();
  const review = await db.query.reviews.findFirst({ where: eq(reviews.id, id) });
  if (!review) return fail(404, "not_found");
  await db.update(reviews).set({ status: body.status }).where(eq(reviews.id, id));
  if (body.status === "approved") {
    const author = await db.query.users.findFirst({ where: eq(users.id, review.userId) });
    if (author) await notifyUsers(db, [author], "review", (t) => ({ title: t("notif.reviewApprovedTitle"), body: t("notif.reviewApprovedBody") }), { link: "/avis" });
  }
  return ok({ done: true });
}
