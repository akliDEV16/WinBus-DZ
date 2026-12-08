import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { TicketCheck } from "lucide-react";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import { getDb } from "@/lib/db";
import { communes, reservations, routes, tickets, trips, users } from "@/lib/db/schema";
import { adminPath } from "@/lib/session";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("bookingsTitle") };
}

const FILTERS = ["all", "valid", "used", "cancelled"] as const;

/** Toutes les réservations : billets validés, non utilisés, annulés */
export default async function AdminBookings({ searchParams }: PageProps<"/console/reservations">) {
  const t = await getTranslations("admin");
  const tt = await getTranslations("tickets");
  const format = await getFormatter();
  const sp = await searchParams;
  const filter = (FILTERS as readonly string[]).includes(String(sp.billets)) ? (String(sp.billets) as (typeof FILTERS)[number]) : "all";
  const db = await getDb();
  const rows = await db
    .select({ r: reservations, ticket: tickets, trip: trips, route: routes, passenger: users.name })
    .from(reservations)
    .innerJoin(tickets, eq(tickets.reservationId, reservations.id))
    .innerJoin(trips, eq(trips.id, reservations.tripId))
    .innerJoin(routes, eq(routes.id, trips.routeId))
    .innerJoin(users, eq(users.id, reservations.userId))
    .where(filter === "all" ? undefined : eq(tickets.status, filter))
    .orderBy(desc(reservations.createdAt))
    .limit(200);
  const ids = [...new Set(rows.flatMap((x) => [x.route.originCommuneId, x.route.destCommuneId]))];
  const names = ids.length ? await db.select({ id: communes.id, name: communes.name }).from(communes) : [];
  const n = (id: number) => names.find((c) => c.id === id)?.name ?? "";
  const tone = { valid: "success", used: "primary", cancelled: "danger" } as const;
  const label = { valid: "statusValid", used: "statusUsed", cancelled: "statusCancelled" } as const;
  const base = adminPath();
  return (
    <>
      <PageHeader title={t("bookingsTitle")} subtitle={t("bookingsSubtitle")} icon={<TicketCheck className="size-5" />} />
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link key={f} href={`${base}/reservations?billets=${f}`} className={cn("rounded-full border px-3 py-1.5 text-sm font-medium", f === filter ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-surface-2")}>
            {t(`ticketFilter.${f}`)}
          </Link>
        ))}
      </div>
      {rows.length === 0 ? (
        <Empty text={t("noBookings")} />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-surface-2 text-xs text-muted">
              <tr>
                <th className="px-3 py-2 text-start">{tt("reservationNo")}</th>
                <th className="px-3 py-2 text-start">{tt("passenger")}</th>
                <th className="px-3 py-2 text-start">{tt("from")} → {tt("to")}</th>
                <th className="px-3 py-2 text-start">{tt("date")}</th>
                <th className="px-3 py-2 text-start">{tt("seats")}</th>
                <th className="px-3 py-2 text-start">{tt("status")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ r, ticket, trip, route, passenger }) => {
                const from = trip.direction === 0 ? route.originCommuneId : route.destCommuneId;
                const to = trip.direction === 0 ? route.destCommuneId : route.originCommuneId;
                return (
                  <tr key={r.id} className="border-t border-border">
                    <td className="px-3 py-2 font-medium" dir="ltr">{r.code}</td>
                    <td className="px-3 py-2">{passenger}</td>
                    <td className="px-3 py-2">
                      {n(from)} → {n(to)} <span className="text-xs text-muted">({route.code})</span>
                    </td>
                    <td className="px-3 py-2">{format.dateTime(trip.departAt, { dateStyle: "short", timeStyle: "short" })}</td>
                    <td className="px-3 py-2">{r.seats}</td>
                    <td className="px-3 py-2">
                      <Badge tone={tone[ticket.status]}>{tt(label[ticket.status])}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}
