import "server-only";
import type { Db } from "./db";
import { reports, type ReportType, type User } from "./db/schema";
import { invalidateSnapshot, liveSnapshot } from "./data";
import { haversine, lineGeometry, projectOnLine, stopName } from "./network";
import { lineFollowers, notifyAdmins, notifyUsers, onceOnly } from "./notify";

export type NewReport = {
  lineId: string;
  stopId?: string | null;
  type: ReportType;
  delayMinutes?: number | null;
  note?: string | null;
  lat?: number | null;
  lng?: number | null;
  source?: "app" | "voice" | "driver";
};

/**
 * Enregistre un signalement puis prévient :
 * - les voyageurs qui suivent la ligne (cloche + push, e-mail pour une panne)
 * - les administrateurs en cas de panne
 * La position GPS (si fournie) n'est jamais enregistrée : elle sert seulement à vérifier
 * que la personne est bien près de la ligne (le signalement compte alors davantage).
 */
export async function createReport(db: Db, user: User, input: NewReport) {
  const { network } = await liveSnapshot();
  const line = network.lines.find((l) => l.id === input.lineId);
  if (!line) return { error: "unknown_line" as const };
  const stopId = input.stopId && line.stopIds.includes(input.stopId) ? input.stopId : null;

  let geoVerified = false;
  let nearestStopId = stopId;
  if (typeof input.lat === "number" && typeof input.lng === "number") {
    const geo = lineGeometry(network, line);
    const { offLineM } = projectOnLine(geo, { lat: input.lat, lng: input.lng });
    geoVerified = offLineM <= 400;
    if (!nearestStopId) {
      nearestStopId = geo.stops.map((s) => ({ s, d: haversine(s, { lat: input.lat!, lng: input.lng! }) })).sort((a, b) => a.d - b.d)[0]?.s.id ?? null;
    }
  }
  const delayMinutes = input.type === "delay" ? Math.min(60, Math.max(1, input.delayMinutes ?? 10)) : null;
  const [row] = await db
    .insert(reports)
    .values({
      userId: user.id,
      lineId: line.id,
      stopId: nearestStopId,
      type: input.type,
      delayMinutes,
      note: input.note?.trim().slice(0, 280) || null,
      source: input.source ?? (user.role === "driver" ? "driver" : "app"),
      geoVerified,
      createdAt: Date.now(),
    })
    .returning();
  invalidateSnapshot();

  // Une seule alerte par ligne et par type toutes les 15 minutes
  const slot = Math.floor(Date.now() / (15 * 60_000));
  if (await onceOnly(db, `line:${line.id}:${input.type}:${slot}`)) {
    const stop = network.stops.find((s) => s.id === nearestStopId);
    const followers = await lineFollowers(db, line.id, user.id);
    await notifyUsers(
      db,
      followers,
      "line_alert",
      (t, recipient) => {
        const type = t(`reportTypes.${input.type}`);
        const minutes = delayMinutes ? String(delayMinutes) : "none";
        return {
          title: t("notif.lineAlertTitle", { code: line.code, type }),
          body: stop ? t("notif.lineAlertBody", { type, stop: stopName(stop, recipient.locale), minutes }) : t("notif.lineAlertBodyNoStop", { type, minutes }),
        };
      },
      { link: `/lignes#${line.id}`, email: input.type === "breakdown" },
    );
    if (input.type === "breakdown") {
      await notifyAdmins(
        db,
        "breakdown",
        (t, recipient) => ({
          title: t("notif.breakdownAdminTitle", { code: line.code }),
          body: stop ? t("notif.lineAlertBody", { type: t("reportTypes.breakdown"), stop: stopName(stop, recipient.locale), minutes: "none" }) : t("notif.lineAlertBodyNoStop", { type: t("reportTypes.breakdown"), minutes: "none" }),
        }),
        { link: "/console/signalements" },
      );
    }
  }
  return { report: row, geoVerified };
}
