/**
 * ===============================================================
 *  Modèle de retards WinBus DZ
 * ===============================================================
 * 1. Retard EN COURS : signalements « retard » des 30 dernières minutes,
 *    pondérés par la fiabilité (confiance de l'auteur, GPS vérifié,
 *    confirmations / contestations des autres voyageurs, chauffeur).
 * 2. Retard PRÉVU (apprentissage sur l'historique) : pour chaque ligne et
 *    chaque heure de la journée, probabilité qu'il y ait un retard × retard
 *    moyen observé, les jours récents comptent plus (demi-vie 7 jours),
 *    lissé avec les heures voisines.
 * Le temps d'arrivée affiché utilise le retard signalé s'il existe,
 * sinon le retard prévu par le modèle.
 */
import { DAY, MINUTE, dayNumber, minutesOfDay } from "./time";
import type { LineDelay } from "./network";

export type DelayReport = {
  id: number;
  lineId: string;
  stopId: string | null;
  type: "delay" | "crowded" | "breakdown" | "detour" | "stop_blocked";
  delayMinutes: number | null;
  source: string;
  geoVerified: boolean;
  trust: number;
  agree: number;
  disagree: number;
  createdAt: number;
};

export const HISTORY_DAYS = 21;
const LIVE_WINDOW = 30 * MINUTE;
const BREAKDOWN_WINDOW = 60 * MINUTE;
const HALF_LIFE_DAYS = 7;

export function reportWeight(r: DelayReport): number {
  // Un capteur en gare est la source la plus fiable, puis le chauffeur
  const source = r.source === "sensor" ? 3 : r.source === "driver" ? 2 : 1;
  const geo = r.geoVerified ? 1.5 : 1;
  const neighbours = Math.max(0, 1 + 0.5 * r.agree - 0.75 * r.disagree);
  return source * geo * r.trust * neighbours;
}

export type LineForecast = {
  lineId: string;
  hourly: { hour: number; expectedDelay: number; probability: number; crowdedProbability: number }[];
  peakHours: number[];
  reportsCount: number;
};

/** Apprend le profil horaire des retards de chaque ligne */
export function learnDelayProfiles(lineIds: string[], reports: DelayReport[], now: number): Record<string, LineForecast> {
  const since = now - HISTORY_DAYS * DAY;
  const result: Record<string, LineForecast> = {};
  for (const lineId of lineIds) {
    const own = reports.filter((r) => r.lineId === lineId && r.createdAt >= since && r.createdAt <= now);
    const totalDays = Math.max(7, HISTORY_DAYS);
    const raw = Array.from({ length: 24 }, (_, hour) => {
      const inHour = own.filter((r) => Math.floor(minutesOfDay(r.createdAt) / 60) === hour);
      const delays = inHour.filter((r) => r.type === "delay");
      let sw = 0;
      let sd = 0;
      const days = new Set<number>();
      for (const r of delays) {
        const w = reportWeight(r) * Math.pow(0.5, (now - r.createdAt) / DAY / HALF_LIFE_DAYS);
        sw += w;
        sd += w * (r.delayMinutes ?? 10);
        days.add(dayNumber(r.createdAt));
      }
      const crowdedDays = new Set(inHour.filter((r) => r.type === "crowded").map((r) => dayNumber(r.createdAt)));
      const probability = days.size / totalDays;
      const mean = sw > 0 ? sd / sw : 0;
      return { hour, probability, mean, crowdedProbability: crowdedDays.size / totalDays };
    });
    const hourly = raw.map((h, i) => {
      const prev = raw[(i + 23) % 24];
      const next = raw[(i + 1) % 24];
      const p = 0.6 * h.probability + 0.2 * prev.probability + 0.2 * next.probability;
      const mean = h.mean || (prev.mean + next.mean) / 2;
      return {
        hour: h.hour,
        probability: Math.round(Math.min(1, p) * 100) / 100,
        expectedDelay: Math.round(p * mean * 10) / 10,
        crowdedProbability: Math.round(Math.min(1, h.crowdedProbability) * 100) / 100,
      };
    });
    const peakHours = hourly.filter((h) => h.expectedDelay >= 3).map((h) => h.hour);
    result[lineId] = { lineId, hourly, peakHours, reportsCount: own.length };
  }
  return result;
}

export type LiveLineState = {
  lineId: string;
  delay: LineDelay;
  liveReports: number;
  crowded: boolean;
  disruption: "breakdown" | "detour" | "stop_blocked" | null;
  disruptionStopId: string | null;
};

/** Combine signalements récents et modèle appris pour obtenir le retard à appliquer maintenant */
export function currentLineStates(lineIds: string[], reports: DelayReport[], profiles: Record<string, LineForecast>, now: number): Record<string, LiveLineState> {
  const result: Record<string, LiveLineState> = {};
  const hour = Math.floor(minutesOfDay(now) / 60);
  for (const lineId of lineIds) {
    const recent = reports.filter((r) => r.lineId === lineId && now - r.createdAt <= LIVE_WINDOW && r.createdAt <= now);
    const delays = recent.filter((r) => r.type === "delay");
    let sw = 0;
    let sd = 0;
    for (const r of delays) {
      const w = reportWeight(r);
      sw += w;
      sd += w * (r.delayMinutes ?? 10);
    }
    const breakdown = reports
      .filter((r) => r.lineId === lineId && r.type === "breakdown" && now - r.createdAt <= BREAKDOWN_WINDOW && reportWeight(r) >= 0.75)
      .at(-1);
    const otherDisruption = recent.filter((r) => (r.type === "detour" || r.type === "stop_blocked") && reportWeight(r) >= 0.75).at(-1);
    const crowdedWeight = recent.filter((r) => r.type === "crowded").reduce((s, r) => s + reportWeight(r), 0);
    const predicted = profiles[lineId]?.hourly[hour]?.expectedDelay ?? 0;

    let delay: LineDelay;
    if (sw >= 0.75) delay = { minutes: Math.min(30, Math.round(sd / sw)), source: "reported" };
    else if (predicted >= 1) delay = { minutes: Math.round(predicted), source: "predicted" };
    else delay = { minutes: 0, source: "none" };
    delay.breakdownStopId = breakdown?.stopId ?? null;

    result[lineId] = {
      lineId,
      delay,
      liveReports: recent.length,
      crowded: crowdedWeight >= 1,
      disruption: breakdown ? "breakdown" : (otherDisruption?.type as LiveLineState["disruption"]) ?? null,
      disruptionStopId: breakdown?.stopId ?? otherDisruption?.stopId ?? null,
    };
  }
  return result;
}
