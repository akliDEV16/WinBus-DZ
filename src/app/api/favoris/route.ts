import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { favorites } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { liveSnapshot } from "@/lib/data";

export async function GET() {
  const user = await requireUser();
  if (!user) return fail(401, "unauthorized");
  const db = await getDb();
  const rows = await db.select({ lineId: favorites.lineId }).from(favorites).where(eq(favorites.userId, user.id));
  return ok({ lineIds: rows.map((r) => r.lineId) });
}

const schema = z.object({ lineId: z.string().max(60), follow: z.boolean() });

/** Suivre / ne plus suivre une ligne */
export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return fail(401, "unauthorized");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const { network } = await liveSnapshot();
  if (!network.lines.some((l) => l.id === body.lineId)) return fail(404, "unknown_line");
  const db = await getDb();
  if (body.follow) await db.insert(favorites).values({ userId: user.id, lineId: body.lineId, createdAt: Date.now() }).onConflictDoNothing();
  else await db.delete(favorites).where(and(eq(favorites.userId, user.id), eq(favorites.lineId, body.lineId)));
  return ok({ done: true });
}
