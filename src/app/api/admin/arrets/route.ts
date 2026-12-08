import { z } from "zod";
import { getDb } from "@/lib/db";
import { stops } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { invalidateSnapshot } from "@/lib/data";

const schema = z.object({
  nameFr: z.string().trim().min(2).max(80),
  nameEn: z.string().trim().max(80).optional(),
  nameAr: z.string().trim().max(80).optional(),
  lat: z.number().min(35).max(38),
  lng: z.number().min(2).max(6),
});

/** Ajouter un arrêt (placé en touchant la carte) */
export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail(403, "forbidden");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const db = await getDb();
  const id =
    body.nameFr
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) +
    "-" +
    Date.now().toString(36).slice(-4);
  await db.insert(stops).values({ id, nameFr: body.nameFr, nameEn: body.nameEn || body.nameFr, nameAr: body.nameAr || body.nameFr, lat: body.lat, lng: body.lng, createdAt: Date.now() });
  invalidateSnapshot();
  return ok({ id });
}
