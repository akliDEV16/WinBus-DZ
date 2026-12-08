import "server-only";
import { and, eq } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";
import { ROUTE_SEEDS, TIZI_OUZOU_DAIRAS, WILAYAS } from "../geo-data";

type Db = LibSQLDatabase<typeof schema>;

/** Chef-lieu utilisé pour une wilaya dont les communes ne sont pas encore saisies */
export function chefLieu(code: number, name: string) {
  return code === 16 ? "Alger-Centre" : name;
}

/** Installe les 58 wilayas, les daïras/communes de Tizi Ouzou et les trajets de démonstration */
export async function ensureGeo(db: Db) {
  const any = await db.query.wilayas.findFirst();
  if (any) return;
  await db.insert(schema.wilayas).values(WILAYAS.map((w) => ({ id: w.code, nameFr: w.fr, nameAr: w.ar }))).onConflictDoNothing();
  for (const d of TIZI_OUZOU_DAIRAS) {
    const [daira] = await db.insert(schema.dairas).values({ wilayaId: 15, name: d.name }).onConflictDoNothing().returning({ id: schema.dairas.id });
    if (!daira) continue;
    await db
      .insert(schema.communes)
      .values(d.communes.map((name) => ({ wilayaId: 15, dairaId: daira.id, name })))
      .onConflictDoNothing();
  }
  await db
    .insert(schema.communes)
    .values(WILAYAS.filter((w) => w.code !== 15).map((w) => ({ wilayaId: w.code, name: chefLieu(w.code, w.fr) })))
    .onConflictDoNothing();
  const all = await db.select().from(schema.communes);
  const find = (name: string, wilaya: number) => all.find((c) => c.name === name && c.wilayaId === wilaya) ?? all.find((c) => c.name === chefLieu(wilaya, name) && c.wilayaId === wilaya);
  const now = Date.now();
  for (const r of ROUTE_SEEDS) {
    const origin = find(r.origin, 15);
    const dest = find(r.dest, r.destWilaya);
    if (!origin || !dest) continue;
    await db.insert(schema.routes).values({
      code: r.code,
      kind: r.kind,
      originCommuneId: origin.id,
      destCommuneId: dest.id,
      via: JSON.stringify(r.via),
      priceDa: r.price,
      durationMin: r.duration,
      seats: r.seats,
      departures: JSON.stringify(r.departures),
      createdAt: now,
    });
  }
}

/** Affecte le chauffeur de démonstration au trajet Tizi Ouzou ↔ Alger */
export async function seedDemoAssignment(db: Db, driverEmail: string) {
  const driver = await db.query.users.findFirst({ where: eq(schema.users.email, driverEmail) });
  const route = await db.query.routes.findFirst({ where: eq(schema.routes.code, "TO-ALG") });
  if (!driver || !route) return;
  const existing = await db.query.driverAssignments.findFirst({ where: and(eq(schema.driverAssignments.driverId, driver.id), eq(schema.driverAssignments.active, true)) });
  if (!existing) await db.insert(schema.driverAssignments).values({ driverId: driver.id, routeId: route.id, active: true, assignedAt: Date.now() });
}
