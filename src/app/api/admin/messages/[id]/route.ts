import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { messages } from "@/lib/db/schema";
import { fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";

/** Marquer un message comme lu */
export async function POST(_request: Request, ctx: RouteContext<"/api/admin/messages/[id]">) {
  const admin = await requireAdmin();
  if (!admin) return fail(403, "forbidden");
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return fail(400, "invalid_input");
  const db = await getDb();
  await db.update(messages).set({ read: true }).where(eq(messages.id, id));
  return ok({ done: true });
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/admin/messages/[id]">) {
  const admin = await requireAdmin();
  if (!admin) return fail(403, "forbidden");
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return fail(400, "invalid_input");
  const db = await getDb();
  await db.delete(messages).where(eq(messages.id, id));
  return ok({ done: true });
}
