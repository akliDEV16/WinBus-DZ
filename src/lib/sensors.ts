import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import type { Db } from "./db";
import { passages, reports, sensors } from "./db/schema";
import { invalidateSnapshot, liveSnapshot } from "./data";
import { departures, lineGeometry } from "./network";
import { MINUTE, startOfDay } from "./time";
import { alertLine } from "./reports";

/**
 * Capteurs en gare (ESP32 + lecteur RFID) :
 * chaque bus porte un badge ; quand il passe devant le lecteur, le capteur envoie
 * la ligne du bus. Le serveur compare l'heure réelle à l'heure prévue → retard mesuré.
 */
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function newSensorToken() {
  return `wbs_${randomBytes(18).toString("base64url")}`;
}

/** Retard observé (minutes) par rapport au passage prévu le plus proche */
export function observedDelay(network: Awaited<ReturnType<typeof liveSnapshot>>["network"], lineId: string, stopId: string, now: number): { delay: number; direction: 0 | 1 } | null {
  const line = network.lines.find((l) => l.id === lineId);
  if (!line) return null;
  const idx = line.stopIds.indexOf(stopId);
  if (idx === -1) return null;
  const geo = lineGeometry(network, line);
  const dayStart = startOfDay(now);
  let best: { delay: number; direction: 0 | 1 } | null = null;
  for (const direction of [0, 1] as const) {
    for (const dep of departures(line, direction)) {
      const scheduled = dayStart + (dep + geo.offsets[direction][idx]) * MINUTE;
      const delay = Math.round((now - scheduled) / MINUTE);
      // On ne compte que les retards (et les petites avances) plausibles
      if (delay < -3 || delay > 45) continue;
      if (!best || Math.abs(delay) < Math.abs(best.delay)) best = { delay, direction };
    }
  }
  return best;
}

export async function recordPassage(db: Db, sensor: typeof sensors.$inferSelect, input: { lineId: string; busTag?: string | null; forcedDelay?: number | null }) {
  const { network } = await liveSnapshot();
  const line = network.lines.find((l) => l.id === input.lineId);
  if (!line || !line.stopIds.includes(sensor.stopId)) return { error: "unknown_line" as const };
  const now = Date.now();
  const measured = input.forcedDelay !== undefined && input.forcedDelay !== null ? { delay: input.forcedDelay, direction: null } : observedDelay(network, line.id, sensor.stopId, now);
  const delay = measured ? Math.max(0, measured.delay) : null;
  await db.insert(passages).values({
    sensorId: sensor.id,
    stopId: sensor.stopId,
    lineId: line.id,
    direction: measured?.direction ?? null,
    busTag: input.busTag?.slice(0, 40) ?? null,
    observedDelay: delay,
    createdAt: now,
  });
  await db.update(sensors).set({ lastSeenAt: now }).where(eq(sensors.id, sensor.id));
  // Retard mesuré d'au moins 2 minutes : signalement certifié (poids maximal) + alerte
  if (delay !== null && delay >= 2) {
    await db.insert(reports).values({ lineId: line.id, stopId: sensor.stopId, type: "delay", delayMinutes: Math.min(60, delay), source: "sensor", geoVerified: true, note: sensor.name, createdAt: now });
    await alertLine(db, network, line, sensor.stopId, "delay", Math.min(60, delay), null);
  }
  invalidateSnapshot();
  return { delay };
}
