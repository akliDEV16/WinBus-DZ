import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { AlertTriangle, Bus, Map, Mic, Route, Siren, SteeringWheel, Users } from "lucide-react";
import { Alert, Card, Empty, LineBadge, buttonClasses } from "@/components/ui";
import { LineStatus } from "@/components/network/line-status";
import { HomeArrivals } from "@/components/space/home-arrivals";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { favorites } from "@/lib/db/schema";
import { liveSnapshot, recentReports } from "@/lib/data";
import { arrivalsAtStop, stopName } from "@/lib/network";
import { redirect } from "next/navigation";
import { startOfDay } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("dashboard") };
}

export default async function DashboardPage() {
  const user = await requireUser();
  if (!user) redirect("/connexion");
  const t = await getTranslations("dashboard");
  const tn = await getTranslations("nav");
  const tm = await getTranslations("myLines");
  const tr = await getTranslations("reportTypes");
  const locale = await getLocale();
  const db = await getDb();
  const snap = await liveSnapshot();
  const fav = (await db.select({ lineId: favorites.lineId }).from(favorites).where(eq(favorites.userId, user.id))).map((f) => f.lineId);
  const myLines = snap.network.lines.filter((l) => fav.includes(l.id));
  const reports = await recentReports(40);
  const today = startOfDay(snap.now);
  const alerts = reports.filter((r) => fav.includes(r.lineId)).slice(0, 5);
  const home = snap.network.stops.find((s) => s.id === user.homeStopId);
  const homeArrivals = home ? arrivalsAtStop(snap.network, home.id, snap.delays, snap.buses, snap.now, 2) : [];
  const delayedLines = Object.values(snap.states).filter((s) => s.delay.minutes > 0 || s.disruption).length;

  const stats = [
    { label: t("busesNow"), value: snap.buses.length, icon: Bus },
    { label: t("reportsToday"), value: reports.filter((r) => r.createdAt >= today).length, icon: Siren },
    { label: t("linesDelayed"), value: delayedLines, icon: AlertTriangle },
  ];
  const actions = [
    { href: "/carte", label: tn("map"), icon: Map },
    { href: "/itineraire", label: tn("route"), icon: Route },
    { href: "/espace/signaler", label: tn("report"), icon: Siren },
    { href: "/espace/assistant", label: tn("assistant"), icon: Mic },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{t("hello", { name: user.name.split(" ")[0] })}</h1>
        <p className="text-muted">{t("subtitle")}</p>
      </div>

      {user.role === "user" && user.wantsDriver && <Alert tone="warning">{t("pendingDriver")}</Alert>}
      {user.role === "driver" && (
        <Alert tone="primary" className="flex flex-wrap items-center justify-between gap-3">
          <span>{t("driverCta")}</span>
          <Link href="/espace/chauffeur" className={buttonClasses("primary", "sm")}>
            <SteeringWheel className="size-4" aria-hidden />
            {tn("driver")}
          </Link>
        </Alert>
      )}

      <div className="grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <Card key={s.label} className="p-4">
            <s.icon className="mb-2 size-5 text-primary" aria-hidden />
            <p className="text-2xl font-bold tabular-nums">{s.value}</p>
            <p className="text-xs text-muted">{s.label}</p>
          </Card>
        ))}
      </div>

      <div>
        <h2 className="mb-3 font-semibold">{t("quickActions")}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {actions.map((a) => (
            <Link key={a.href} href={a.href} className="card group flex flex-col items-center gap-2 p-4 text-center text-sm font-semibold transition hover:-translate-y-0.5 hover:border-primary/40">
              <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-white">
                <a.icon className="size-5" aria-hidden />
              </span>
              {a.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-1 font-semibold">{home ? tm("nextAtHome", { stop: stopName(home, locale) }) : tm("homeStop")}</h2>
          {home ? (
            <HomeArrivals stopId={home.id} network={snap.network} initial={homeArrivals} initialNow={snap.now} lineIds={fav} />
          ) : (
            <Empty text={tm("setHomeStop")} action={<Link href="/espace/profil" className={buttonClasses("outline", "sm")}>{tm("setHomeStop")}</Link>} />
          )}
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">{tm("title")}</h2>
          {myLines.length ? (
            <ul className="space-y-3">
              {myLines.map((l) => (
                <li key={l.id} className="flex items-start gap-3">
                  <LineBadge code={l.code} color={l.color} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{l.name}</p>
                    <LineStatus line={l} state={snap.states[l.id]} now={snap.now} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty text={tm("empty")} action={<Link href="/lignes" className={buttonClasses("outline", "sm")}>{tm("add")}</Link>} />
          )}
        </Card>
      </div>

      <Card>
        <h2 className="mb-3 font-semibold">{t("alerts")}</h2>
        {alerts.length ? (
          <ul className="divide-y divide-border">
            {alerts.map((r) => {
              const line = snap.network.lines.find((l) => l.id === r.lineId);
              const stop = snap.network.stops.find((s) => s.id === r.stopId);
              return (
                <li key={r.id} className="flex items-center gap-3 py-2.5 text-sm">
                  {line && <LineBadge code={line.code} color={line.color} />}
                  <span className="font-medium">{tr(r.type)}</span>
                  {r.delayMinutes ? <span className="text-warning">+{r.delayMinutes} min</span> : null}
                  {stop && <span className="truncate text-muted">· {stopName(stop, locale)}</span>}
                  {r.type === "crowded" && <Users className="ms-auto size-4 text-primary" aria-hidden />}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted">{t("noAlerts")}</p>
        )}
      </Card>
    </div>
  );
}
