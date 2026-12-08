import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { ArrowRight, Ticket } from "lucide-react";
import { Badge, Card, Empty, PageHeader, buttonClasses } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { userReservations } from "@/lib/booking";
import { nowMs } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("tickets");
  return { title: t("title") };
}

export default async function ReservationsPage() {
  const user = await requireUser();
  if (!user) redirect("/connexion");
  if (user.role === "driver") redirect("/espace/chauffeur");
  const t = await getTranslations("tickets");
  const tb = await getTranslations("booking");
  const format = await getFormatter();
  const now = nowMs();
  const list = await userReservations(user.id);
  const isActive = (r: (typeof list)[number]) => r.status === "confirmed" && r.ticketStatus === "valid" && r.departAt > now - 12 * 3600_000;
  const active = list.filter(isActive).sort((a, b) => a.departAt - b.departAt);
  const history = list.filter((r) => !isActive(r));
  const state = (r: (typeof list)[number]) => (r.status === "cancelled" || r.ticketStatus === "cancelled" ? "cancelled" : r.ticketStatus === "used" ? "used" : r.departAt < now - 12 * 3600_000 ? "expired" : "valid");
  const tone = { valid: "success", used: "primary", cancelled: "danger", expired: "neutral" } as const;
  const label = { valid: "statusValid", used: "statusUsed", cancelled: "statusCancelled", expired: "statusExpired" } as const;
  const Row = ({ r }: { r: (typeof list)[number] }) => (
    <li>
      <Link href={`/espace/reservations/${r.reservationId}`} className="card flex flex-wrap items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:border-primary/40">
        <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Ticket className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-semibold">
            {r.from.commune}
            <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
            {r.to.commune}
          </p>
          <p className="text-xs text-muted">
            {format.dateTime(r.departAt, { dateStyle: "medium", timeStyle: "short" })} · {r.seats} × {tb("perSeat", { price: r.priceDa })} · <span dir="ltr">{r.code}</span>
          </p>
        </div>
        <Badge tone={tone[state(r)]}>{t(label[state(r)])}</Badge>
      </Link>
    </li>
  );
  return (
    <>
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        icon={<Ticket className="size-5" />}
        actions={
          <Link href="/voyages" className={buttonClasses("primary", "sm")}>
            {t("bookNow")}
          </Link>
        }
      />
      <div className="space-y-6">
        <section>
          <h2 className="mb-3 font-semibold">{t("active")}</h2>
          {active.length ? <ul className="space-y-3">{active.map((r) => <Row key={r.reservationId} r={r} />)}</ul> : <Empty text={t("empty")} action={<Link href="/voyages" className={buttonClasses("outline", "sm")}>{t("bookNow")}</Link>} />}
        </section>
        <section>
          <h2 className="mb-3 font-semibold">{t("history")}</h2>
          {history.length ? <ul className="space-y-3">{history.map((r) => <Row key={r.reservationId} r={r} />)}</ul> : <Card className="text-sm text-muted">{t("empty")}</Card>}
        </section>
      </div>
    </>
  );
}
