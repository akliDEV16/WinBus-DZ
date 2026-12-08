import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { reviews, users } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { notifyAdmins } from "@/lib/notify";

/** Avis publiés (validés par l'admin) */
export async function GET() {
  const db = await getDb();
  const rows = await db
    .select({ id: reviews.id, rating: reviews.rating, comment: reviews.comment, createdAt: reviews.createdAt, name: users.name })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .where(eq(reviews.status, "approved"))
    .orderBy(desc(reviews.createdAt))
    .limit(30);
  return ok({ reviews: rows.map((r) => ({ ...r, name: r.name.split(" ")[0] })) });
}

const schema = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().min(5).max(600) });

/** Nouvel avis : publié seulement après modération */
export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return fail(401, "unauthorized");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const db = await getDb();
  const existing = await db.query.reviews.findFirst({ where: and(eq(reviews.userId, user.id)) });
  if (existing && existing.status !== "rejected") return fail(409, "already_reviewed");
  await db.insert(reviews).values({ userId: user.id, rating: body.rating, comment: body.comment, createdAt: Date.now() });
  await notifyAdmins(db, "review", (t) => ({ title: t("notif.reviewTitle"), body: t("notif.reviewBody", { name: user.name, rating: body.rating }) }), { link: "/console/avis" });
  return ok({ done: true });
}
