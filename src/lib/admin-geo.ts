import "server-only";
import { inArray, or } from "drizzle-orm";
import type { Db } from "./db";
import { routes } from "./db/schema";

/** Une commune est-elle utilisée par un trajet ? (on refuse alors sa suppression) */
export async function communesInUse(db: Db, ids: number[]) {
  if (!ids.length) return false;
  const used = await db.select({ id: routes.id }).from(routes).where(or(inArray(routes.originCommuneId, ids), inArray(routes.destCommuneId, ids))).limit(1);
  return used.length > 0;
}
