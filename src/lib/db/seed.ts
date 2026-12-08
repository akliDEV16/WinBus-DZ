import "server-only";
import bcrypt from "bcryptjs";
import { eq, inArray } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";
import { LINE_SEEDS, STOP_SEEDS } from "../network-data";
import { DAY, MINUTE, startOfDay } from "../time";
import { createHash, randomBytes } from "node:crypto";

type Db = LibSQLDatabase<typeof schema>;

export const DEMO_EMAIL = "demo@winbus.dz";
export const DEMO_DRIVER_EMAIL = "chauffeur@winbus.dz";
export const DEMO_PASSWORD = "Demo2026!";

/** Crée (ou remet en état) le compte administrateur défini dans les variables d'environnement */
export async function ensureAdmin(db: Db) {
  const email = (process.env.ADMIN_EMAIL || "admin@winbus.dz").toLowerCase().trim();
  // Sécurité : en ligne, sans ADMIN_PASSWORD défini, le mot de passe par défaut (visible sur GitHub)
  // est remplacé par un mot de passe aléatoire → l'administration reste fermée.
  const fallback = process.env.VERCEL ? `${Date.now()}-${Math.random()}-${Math.random()}` : "WinBus-Admin-2026!";
  if (process.env.VERCEL && !process.env.ADMIN_PASSWORD) console.warn("ADMIN_PASSWORD manquant : administration désactivée.");
  const password = process.env.ADMIN_PASSWORD || fallback;
  const existing = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  if (!existing) {
    await db.insert(schema.users).values({
      name: process.env.ADMIN_NAME || "Administrateur WinBus",
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role: "admin",
      status: "active",
      createdAt: Date.now(),
    });
    return;
  }
  const same = await bcrypt.compare(password, existing.passwordHash);
  if (!same || existing.role !== "admin" || existing.status !== "active") {
    await db
      .update(schema.users)
      .set({ passwordHash: same ? existing.passwordHash : await bcrypt.hash(password, 10), role: "admin", status: "active" })
      .where(eq(schema.users.id, existing.id));
  }
}

/** Installe le réseau de démonstration (arrêts + lignes) s'il n'existe pas encore */
export async function ensureNetwork(db: Db) {
  const any = await db.query.lines.findFirst();
  if (any) return;
  const now = Date.now();
  await db
    .insert(schema.stops)
    .values(STOP_SEEDS.map((s) => ({ id: s.id, nameFr: s.fr, nameEn: s.en, nameAr: s.ar, lat: s.lat, lng: s.lng, createdAt: now })))
    .onConflictDoNothing();
  await db
    .insert(schema.lines)
    .values(LINE_SEEDS.map((l) => ({ ...l, stopIds: JSON.stringify(l.stopIds), active: true, createdAt: now })))
    .onConflictDoNothing();
}

/** Générateur pseudo-aléatoire reproductible */
function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PEOPLE = [
  "Amine Ait Ahmed", "Lynda Hamdi", "Yacine Ouali", "Kahina Belkacem", "Massinissa Saidi", "Thiziri Amrouche",
  "Rachid Haddad", "Sonia Mebarki", "Karim Lounis", "Dihia Chabane", "Meziane Ferhat", "Lamia Rahmani",
  "Idir Djebbar", "Nadia Kaci", "Samir Boudiaf", "Lila Hamiche", "Hocine Tighilt", "Kenza Ouali",
];

/**
 * Profils de retard de démonstration (minutes de retard typiques par tranche horaire).
 * Les heures de pointe (7h-9h et 16h-18h) sont les plus touchées, surtout la ligne universitaire.
 */
const PROFILES: Record<string, { hours: number[]; chance: number; minutes: [number, number] }[]> = {
  l1: [
    { hours: [7, 8], chance: 0.7, minutes: [6, 14] },
    { hours: [16, 17], chance: 0.6, minutes: [5, 12] },
  ],
  u: [
    { hours: [7, 8], chance: 0.8, minutes: [8, 16] },
    { hours: [12, 13], chance: 0.4, minutes: [4, 8] },
    { hours: [16, 17], chance: 0.7, minutes: [6, 12] },
  ],
  l3: [
    { hours: [8, 9], chance: 0.5, minutes: [5, 10] },
    { hours: [17, 18], chance: 0.5, minutes: [5, 10] },
  ],
  l4: [{ hours: [7, 17], chance: 0.35, minutes: [4, 9] }],
};

/** Génère 3 semaines d'historique de signalements + quelques signalements « en direct » */
export async function seedDemoData(db: Db, force = false) {
  if (!force) {
    const any = await db.query.reports.findFirst();
    if (any) return;
  }
  const now = Date.now();
  const rand = random(20261208);
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const people: (typeof schema.users.$inferInsert)[] = PEOPLE.map((name, i) => ({
    name,
    email: name.toLowerCase().replace(/\s+/g, ".") + `.${i}@demo.winbus.dz`,
    passwordHash: hash,
    status: "active",
    homeStopId: STOP_SEEDS[i % STOP_SEEDS.length].id,
    trust: 1 + (i % 3) * 0.2,
    demo: true,
    createdAt: now - (24 - (i % 4)) * DAY,
  }));
  people.push(
    { name: "Compte Démo Jury", email: DEMO_EMAIL, passwordHash: hash, status: "active", homeStopId: "bastos", demo: true, createdAt: now - 20 * DAY },
    { name: "Chauffeur Démo (ligne U)", email: DEMO_DRIVER_EMAIL, passwordHash: hash, role: "driver", status: "active", assignedLineId: "u", demo: true, createdAt: now - 18 * DAY },
    { name: "Ghiles Amrouche", email: "ghiles.amrouche@demo.winbus.dz", passwordHash: hash, status: "pending", homeStopId: "redjaouna", demo: true, createdAt: now - 2 * 60 * MINUTE },
    { name: "Arezki Kaci (chauffeur)", email: "arezki.kaci@demo.winbus.dz", passwordHash: hash, status: "pending", wantsDriver: true, demo: true, createdAt: now - 35 * MINUTE },
  );
  const inserted = await db
    .insert(schema.users)
    .values(people)
    .onConflictDoNothing()
    .returning({ id: schema.users.id, email: schema.users.email, status: schema.users.status, role: schema.users.role });
  const passengers = inserted.filter((u) => u.status === "active" && u.role === "user").map((u) => u.id);
  const demoUser = inserted.find((u) => u.email === DEMO_EMAIL);
  if (demoUser) {
    await db
      .insert(schema.favorites)
      .values(["u", "l1"].map((lineId) => ({ userId: demoUser.id, lineId, createdAt: now })))
      .onConflictDoNothing();
  }
  const pick = () => (passengers.length ? passengers[Math.floor(rand() * passengers.length)] : null);
  const stopOf = (lineId: string) => {
    const line = LINE_SEEDS.find((l) => l.id === lineId)!;
    return line.stopIds[Math.floor(rand() * line.stopIds.length)];
  };

  const rows: (typeof schema.reports.$inferInsert)[] = [];
  const today = startOfDay(now);
  for (let daysAgo = 21; daysAgo >= 1; daysAgo--) {
    const dayStart = today - daysAgo * DAY;
    // Le vendredi (jour 5) le trafic est faible : moins de retards
    const weekday = new Date(dayStart + 12 * 60 * MINUTE).getUTCDay();
    const calm = weekday === 5;
    for (const [lineId, profiles] of Object.entries(PROFILES)) {
      for (const p of profiles) {
        for (const hour of p.hours) {
          if (rand() > p.chance * (calm ? 0.3 : 1)) continue;
          const count = 1 + Math.floor(rand() * 3);
          const minutes = Math.round(p.minutes[0] + rand() * (p.minutes[1] - p.minutes[0]));
          for (let i = 0; i < count; i++) {
            rows.push({
              lineId,
              stopId: stopOf(lineId),
              type: "delay",
              delayMinutes: Math.max(2, minutes + Math.round((rand() * 2 - 1) * 3)),
              source: "demo",
              userId: pick(),
              geoVerified: rand() < 0.55,
              createdAt: dayStart + (hour * 60 + Math.floor(rand() * 55)) * MINUTE,
            });
          }
          if (rand() < 0.5) {
            rows.push({ lineId, stopId: stopOf(lineId), type: "crowded", source: "demo", userId: pick(), createdAt: dayStart + (hour * 60 + Math.floor(rand() * 55)) * MINUTE });
          }
        }
      }
      if (rand() < 0.08) {
        rows.push({ lineId, stopId: stopOf(lineId), type: "breakdown", source: "demo", userId: pick(), geoVerified: true, createdAt: dayStart + Math.floor(7 + rand() * 12) * 60 * MINUTE });
      }
    }
  }
  // Signalements « en direct » pour la démonstration
  rows.push(
    { lineId: "l3", stopId: "chu", type: "delay", delayMinutes: 10, source: "demo", userId: pick(), geoVerified: true, createdAt: now - 12 * MINUTE },
    { lineId: "l3", stopId: "centre", type: "delay", delayMinutes: 12, source: "demo", userId: pick(), createdAt: now - 6 * MINUTE },
    { lineId: "u", stopId: "hasnaoua", type: "crowded", source: "demo", userId: pick(), geoVerified: true, createdAt: now - 5 * MINUTE },
    { lineId: "u", stopId: "2000-logements", type: "crowded", source: "demo", userId: pick(), createdAt: now - 9 * MINUTE },
  );
  for (let i = 0; i < rows.length; i += 200) await db.insert(schema.reports).values(rows.slice(i, i + 200));

  // Capteur RFID de démonstration à la gare de Bouhinoun (son jeton n'est jamais affiché)
  const anySensor = await db.query.sensors.findFirst();
  if (!anySensor) {
    const hidden = createHash("sha256").update(randomBytes(24).toString("hex")).digest("hex");
    await db.insert(schema.sensors).values({ name: "Capteur RFID — Gare multimodale Bouhinoun", stopId: "bouhinoun", tokenHash: hidden, createdAt: now });
  }
}

/** Efface puis régénère les données de démonstration (bouton dans l'espace admin) */
export async function regenerateDemoData(db: Db) {
  const demoUsers = await db.query.users.findMany({ where: eq(schema.users.demo, true), columns: { id: true } });
  const ids = demoUsers.map((u) => u.id);
  await db.delete(schema.reports).where(eq(schema.reports.source, "demo"));
  await db.delete(schema.reports).where(eq(schema.reports.source, "sensor"));
  if (ids.length) {
    await db.delete(schema.confirmations).where(inArray(schema.confirmations.userId, ids));
    await db.delete(schema.notifications).where(inArray(schema.notifications.userId, ids));
    await db.delete(schema.favorites).where(inArray(schema.favorites.userId, ids));
    await db.delete(schema.liveBuses).where(inArray(schema.liveBuses.driverId, ids));
    await db.delete(schema.reports).where(inArray(schema.reports.userId, ids));
    await db.delete(schema.reviews).where(inArray(schema.reviews.userId, ids));
    await db.delete(schema.passages);
    await db.delete(schema.users).where(inArray(schema.users.id, ids));
  }
  await seedDemoData(db, true);
}
