import "server-only";
import { and, count, eq, gte } from "drizzle-orm";
import { getDb } from "./db";
import { reports, users } from "./db/schema";
import { liveSnapshot } from "./data";
import { DAY } from "./time";

export type LineStat = {
  lineId: string;
  code: string;
  name: string;
  delays: number;
  crowded: number;
  breakdowns: number;
  otherIssues: number;
  avgDelay: number;
  peakHours: number[];
  liveDelay: number;
  liveSource: string;
};

export type ReportStats = {
  generatedAt: number;
  periodDays: number;
  totalReports: number;
  activeUsers: number;
  drivers: number;
  pendingUsers: number;
  busesNow: number;
  lines: LineStat[];
  daily: { day: string; total: number }[];
};

/** Statistiques du réseau sur 7 jours (pour le rapport intelligent de l'administrateur) */
export async function computeStats(): Promise<ReportStats> {
  const db = await getDb();
  const snap = await liveSnapshot();
  const since = snap.now - 7 * DAY;
  const rows = await db.select().from(reports).where(and(eq(reports.hidden, false), gte(reports.createdAt, since)));
  const [active] = await db.select({ n: count() }).from(users).where(eq(users.status, "active"));
  const [drivers] = await db.select({ n: count() }).from(users).where(and(eq(users.role, "driver"), eq(users.status, "active")));
  const [pending] = await db.select({ n: count() }).from(users).where(eq(users.status, "pending"));

  const lines: LineStat[] = snap.network.lines.map((l) => {
    const own = rows.filter((r) => r.lineId === l.id);
    const delays = own.filter((r) => r.type === "delay");
    const avgDelay = delays.length ? Math.round((delays.reduce((s, r) => s + (r.delayMinutes ?? 10), 0) / delays.length) * 10) / 10 : 0;
    const state = snap.states[l.id];
    return {
      lineId: l.id,
      code: l.code,
      name: l.name,
      delays: delays.length,
      crowded: own.filter((r) => r.type === "crowded").length,
      breakdowns: own.filter((r) => r.type === "breakdown").length,
      otherIssues: own.filter((r) => r.type === "detour" || r.type === "stop_blocked").length,
      avgDelay,
      peakHours: snap.profiles[l.id]?.peakHours ?? [],
      liveDelay: state?.delay.minutes ?? 0,
      liveSource: state?.delay.source ?? "none",
    };
  });

  const daily = Array.from({ length: 7 }, (_, i) => {
    const start = snap.now - (7 - i) * DAY;
    const end = start + DAY;
    const d = new Date(end);
    return { day: `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`, total: rows.filter((r) => r.createdAt >= start && r.createdAt < end).length };
  });

  return {
    generatedAt: snap.now,
    periodDays: 7,
    totalReports: rows.length,
    activeUsers: active?.n ?? 0,
    drivers: drivers?.n ?? 0,
    pendingUsers: pending?.n ?? 0,
    busesNow: snap.buses.length,
    lines,
    daily,
  };
}

/** Résumé calculé sans IA (secours) */
export function fallbackSummary(stats: ReportStats, locale: string): string {
  const worst = [...stats.lines].sort((a, b) => b.delays * b.avgDelay - a.delays * a.avgDelay)[0];
  const crowded = [...stats.lines].sort((a, b) => b.crowded - a.crowded)[0];
  if (locale === "en")
    return `Over the last ${stats.periodDays} days, passengers sent ${stats.totalReports} reports. Line ${worst?.code} is the most affected by delays (${worst?.delays} reports, ${worst?.avgDelay} min on average, peak hours ${worst?.peakHours.map((h) => `${h}h`).join(", ") || "—"}). Line ${crowded?.code} is the most crowded (${crowded?.crowded} reports). Recommendation: add buses on line ${worst?.code} at peak hours and monitor line ${crowded?.code}.`;
  if (locale === "ar")
    return `خلال آخر ${stats.periodDays} أيام، أرسل الركاب ${stats.totalReports} بلاغًا. الخط ${worst?.code} هو الأكثر تأخرًا (${worst?.delays} بلاغًا، بمعدل ${worst?.avgDelay} دقيقة، ساعات الذروة ${worst?.peakHours.map((h) => `${h}h`).join("، ") || "—"}). الخط ${crowded?.code} هو الأكثر ازدحامًا (${crowded?.crowded} بلاغًا). التوصية: إضافة حافلات على الخط ${worst?.code} في ساعات الذروة ومتابعة الخط ${crowded?.code}.`;
  return `Sur les ${stats.periodDays} derniers jours, les voyageurs ont envoyé ${stats.totalReports} signalements. La ligne ${worst?.code} est la plus touchée par les retards (${worst?.delays} signalements, ${worst?.avgDelay} min en moyenne, heures sensibles : ${worst?.peakHours.map((h) => `${h}h`).join(", ") || "—"}). La ligne ${crowded?.code} est la plus chargée (${crowded?.crowded} signalements de bus bondés). Recommandation : renforcer la ligne ${worst?.code} aux heures de pointe et surveiller la ligne ${crowded?.code}.`;
}
