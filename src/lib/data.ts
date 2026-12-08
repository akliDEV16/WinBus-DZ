import "server-only";
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { confirmations, liveBuses, lines, passages, reports, stops, users } from "./db/schema";
import type { Line, LineDelay, Network, Stop } from "./network";
import { realBuses, simulatedBuses, type BusPosition } from "./network";
import { HISTORY_DAYS, currentLineStates, learnDelayProfiles, type DelayReport, type LineForecast, type LiveLineState } from "./delays";
import { DAY, MINUTE } from "./time";

/** Charge le réseau (arrêts + lignes) depuis la base */
export async function loadNetwork(db?: Db): Promise<Network> {
  const d = db ?? (await getDb());
  const [stopRows, lineRows] = await Promise.all([d.select().from(stops), d.select().from(lines)]);
  const networkStops: Stop[] = stopRows.map((s) => ({ id: s.id, name: { fr: s.nameFr, en: s.nameEn, ar: s.nameAr }, lat: s.lat, lng: s.lng }));
  const ids = new Set(networkStops.map((s) => s.id));
  const networkLines: Line[] = lineRows
    .map((l) => ({
      id: l.id,
      code: l.code,
      name: l.name,
      color: l.color,
      stopIds: (JSON.parse(l.stopIds) as string[]).filter((id) => ids.has(id)),
      headwayMin: l.headwayMin,
      speedKmh: l.speedKmh,
      firstDeparture: l.firstDeparture,
      lastDeparture: l.lastDeparture,
      active: l.active,
    }))
    .sort((a, b) => a.code.localeCompare(b.code, "fr", { numeric: true }));
  return { stops: networkStops, lines: networkLines };
}

/** Signalements récents (21 jours) avec la fiabilité de leur auteur et les votes des voisins */
export async function loadModelReports(db: Db, now: number): Promise<DelayReport[]> {
  const since = now - HISTORY_DAYS * DAY;
  const rows = await db
    .select({
      id: reports.id,
      lineId: reports.lineId,
      stopId: reports.stopId,
      type: reports.type,
      delayMinutes: reports.delayMinutes,
      source: reports.source,
      geoVerified: reports.geoVerified,
      createdAt: reports.createdAt,
      trust: sql<number>`coalesce(${users.trust}, 1)`,
    })
    .from(reports)
    .leftJoin(users, eq(users.id, reports.userId))
    .where(and(eq(reports.hidden, false), gte(reports.createdAt, since)));
  const recentIds = rows.filter((r) => now - r.createdAt < 2 * 60 * MINUTE).map((r) => r.id);
  const votes = recentIds.length
    ? await db
        .select({ reportId: confirmations.reportId, agree: confirmations.agree, n: sql<number>`count(*)` })
        .from(confirmations)
        .where(inArray(confirmations.reportId, recentIds))
        .groupBy(confirmations.reportId, confirmations.agree)
    : [];
  return rows.map((r) => ({
    ...r,
    trust: Number(r.trust) || 1,
    agree: Number(votes.find((v) => v.reportId === r.id && v.agree)?.n ?? 0),
    disagree: Number(votes.find((v) => v.reportId === r.id && !v.agree)?.n ?? 0),
  }));
}

export type LiveSnapshot = {
  now: number;
  network: Network;
  states: Record<string, LiveLineState>;
  profiles: Record<string, LineForecast>;
  delays: Record<string, LineDelay>;
  buses: BusPosition[];
};

let cache: { at: number; value: LiveSnapshot } | null = null;

/** État complet du réseau à l'instant présent (mis en cache 5 secondes) */
export async function liveSnapshot(force = false): Promise<LiveSnapshot> {
  const now = Date.now();
  if (!force && cache && now - cache.at < 5000) return cache.value;
  const db = await getDb();
  const [network, modelReports, live] = await Promise.all([
    loadNetwork(db),
    loadModelReports(db, now),
    db.select().from(liveBuses).where(and(eq(liveBuses.active, true), gte(liveBuses.updatedAt, now - 2 * 60 * MINUTE))),
  ]);
  const lineIds = network.lines.map((l) => l.id);
  const profiles = learnDelayProfiles(lineIds, modelReports, now);
  const states = currentLineStates(lineIds, modelReports, profiles, now);
  const delays = Object.fromEntries(Object.entries(states).map(([id, s]) => [id, s.delay]));
  const buses = [
    ...simulatedBuses(network, delays, now),
    ...realBuses(
      network,
      live.map((b) => ({ driverId: b.driverId, lineId: b.lineId, direction: b.direction, lat: b.lat, lng: b.lng, speedKmh: b.speedKmh, crowded: b.crowded, updatedAt: b.updatedAt })),
    ),
  ];
  const value = { now, network, states, profiles, delays, buses };
  cache = { at: now, value };
  return value;
}

export function invalidateSnapshot() {
  cache = null;
}

/** Derniers signalements visibles (fil d'activité) */
export async function recentReports(limit = 20, lineId?: string) {
  const db = await getDb();
  const since = Date.now() - 6 * 60 * MINUTE;
  const rows = await db
    .select({
      id: reports.id,
      lineId: reports.lineId,
      stopId: reports.stopId,
      type: reports.type,
      delayMinutes: reports.delayMinutes,
      note: reports.note,
      source: reports.source,
      geoVerified: reports.geoVerified,
      userId: reports.userId,
      createdAt: reports.createdAt,
      author: users.name,
    })
    .from(reports)
    .leftJoin(users, eq(users.id, reports.userId))
    .where(and(eq(reports.hidden, false), gte(reports.createdAt, since), lineId ? eq(reports.lineId, lineId) : undefined))
    .orderBy(desc(reports.createdAt))
    .limit(limit);
  const ids = rows.map((r) => r.id);
  const votes = ids.length
    ? await db
        .select({ reportId: confirmations.reportId, agree: confirmations.agree, n: sql<number>`count(*)` })
        .from(confirmations)
        .where(inArray(confirmations.reportId, ids))
        .groupBy(confirmations.reportId, confirmations.agree)
    : [];
  return rows.map((r) => ({
    ...r,
    // Seul le prénom est montré publiquement
    author: r.author ? r.author.split(" ")[0] : null,
    agree: Number(votes.find((v) => v.reportId === r.id && v.agree)?.n ?? 0),
    disagree: Number(votes.find((v) => v.reportId === r.id && !v.agree)?.n ?? 0),
  }));
}
export type RecentReport = Awaited<ReturnType<typeof recentReports>>[number];

/** Derniers passages détectés par un capteur à cet arrêt (2 dernières heures) */
export async function recentPassages(stopId: string) {
  const db = await getDb();
  return db
    .select({ id: passages.id, lineId: passages.lineId, observedDelay: passages.observedDelay, createdAt: passages.createdAt })
    .from(passages)
    .where(and(eq(passages.stopId, stopId), gte(passages.createdAt, Date.now() - 2 * 60 * MINUTE)))
    .orderBy(desc(passages.createdAt))
    .limit(3);
}
export type RecentPassage = Awaited<ReturnType<typeof recentPassages>>[number];
