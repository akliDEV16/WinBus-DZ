import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { and, count, eq, gte, inArray } from "drizzle-orm";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, Lock, QrCode, SteeringWheel } from "lucide-react";
import { Alert, Badge, Card, PageHeader, buttonClasses } from "@/components/ui";
import { DriverConsole } from "@/components/space/driver-console";
import { requireUser } from "@/lib/auth";
import { activeAssignment, loadGeo } from "@/lib/booking";
import { getDb } from "@/lib/db";
import { qrValidations, reservations, trips } from "@/lib/db/schema";
import { MINUTE, nowMs, startOfDay } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("driver");
  return { title: t("dashTitle") };
}

/** Tableau de bord du chauffeur : sa ligne (unique), les départs du jour, le GPS */
export default async function DriverHome() {
  const user = await requireUser();
  if (!user) redirect("/connexion");
  if (user.role !== "driver") redirect("/espace");
  const t = await getTranslations("driver");
  const tb = await getTranslations("booking");
  const format = await getFormatter();
  const locale = await getLocale();
  const now = nowMs();
  const a = await activeAssignment(user.id);
  const db = await getDb();
  const [validated] = await db.select({ n: count() }).from(qrValidations).where(and(eq(qrValidations.driverId, user.id), eq(qrValidations.result, "validated"), gte(qrValidations.createdAt, startOfDay(now))));
  if (!a) {
    return (
      <>
        <PageHeader title={t("dashTitle")} icon={<SteeringWheel className="size-5" />} />
        <Alert tone="warning">{t("noAssignment")}</Alert>
      </>
    );
  }
  const geo = await loadGeo(db);
  const name = (id: number) => geo.communes.find((c) => c.id === id)?.name ?? "";
  const wil = (id: number) => {
    const c = geo.communes.find((x) => x.id === id);
    const w = geo.wilayas.find((x) => x.id === c?.wilayaId);
    return locale === "ar" ? w?.nameAr : w?.nameFr;
  };
  const dayStart = startOfDay(now);
  const departures = [0, 1].flatMap((direction) =>
    a.route.departures.map((time) => {
      const [h, m] = time.split(":").map(Number);
      return { direction, departAt: dayStart + (h * 60 + m) * MINUTE };
    }),
  ).filter((d) => d.departAt > now - 60 * MINUTE).sort((x, y) => x.departAt - y.departAt);
  const tripRows = departures.length
    ? await db
        .select({ departAt: trips.departAt, direction: trips.direction, seats: reservations.seats, status: reservations.status })
        .from(trips)
        .innerJoin(reservations, eq(reservations.tripId, trips.id))
        .where(and(eq(trips.routeId, a.route.id), inArray(trips.departAt, departures.map((d) => d.departAt))))
    : [];
  const booked = (d: { direction: number; departAt: number }) => tripRows.filter((r) => r.departAt === d.departAt && r.direction === d.direction && r.status === "confirmed").reduce((s, r) => s + r.seats, 0);
  return (
    <>
      <PageHeader
        title={t("dashTitle")}
        icon={<SteeringWheel className="size-5" />}
        actions={
          <Link href="/espace/chauffeur/scanner" className={buttonClasses("primary", "lg")}>
            <QrCode className="size-5" aria-hidden />
            {t("scanTitle")}
          </Link>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">{t("assigned")}</h2>
            <Badge tone="primary">{a.route.code}</Badge>
          </div>
          <div className="flex items-center gap-3 text-xl font-black">
            <span>{name(a.route.originCommuneId)}</span>
            <ArrowRight className="size-5 text-primary rtl:-scale-x-100" aria-hidden />
            <span>{name(a.route.destCommuneId)}</span>
          </div>
          <p className="text-sm text-muted">
            {wil(a.route.originCommuneId)} → {wil(a.route.destCommuneId)} · {a.route.kind === "interwilaya" ? tb("interwilaya") : tb("local")} · {tb("perSeat", { price: a.route.priceDa })}
            {a.route.via.length ? ` · ${tb("via", { cities: a.route.via.join(" · ") })}` : ""}
          </p>
          <p className="flex items-center gap-2 text-xs text-muted">
            <Lock className="size-3.5" aria-hidden />
            {t("lockedLine")}
          </p>
          <div>
            <p className="mb-2 text-sm font-semibold">{t("todayTrips")}</p>
            {departures.length ? (
              <ul className="divide-y divide-border">
                {departures.map((d) => (
                  <li key={`${d.direction}-${d.departAt}`} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="font-bold tabular-nums">{format.dateTime(d.departAt, { hour: "2-digit", minute: "2-digit" })}</span>
                    <span className="flex-1 truncate text-muted">
                      {d.direction === 0 ? name(a.route.originCommuneId) : name(a.route.destCommuneId)} → {d.direction === 0 ? name(a.route.destCommuneId) : name(a.route.originCommuneId)}
                    </span>
                    <Badge tone={booked(d) ? "primary" : "neutral"}>{t("booked", { count: booked(d) })}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">{t("noTripsToday")}</p>
            )}
          </div>
        </Card>
        <div className="space-y-5">
          <Card className="p-5">
            <p className="text-3xl font-black text-success">{validated?.n ?? 0}</p>
            <p className="text-sm text-muted">{t("validatedToday")}</p>
          </Card>
          <DriverConsole />
        </div>
      </div>
    </>
  );
}
