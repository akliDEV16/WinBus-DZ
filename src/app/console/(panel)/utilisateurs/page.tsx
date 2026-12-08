import type { Metadata } from "next";
import { nowMs } from "@/lib/time";
import Link from "next/link";
import { and, desc, eq, ne } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { Users } from "lucide-react";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import { UserActions } from "@/components/admin/user-actions";
import { getDb } from "@/lib/db";
import { driverAssignments, routes, users } from "@/lib/db/schema";
import { loadGeo } from "@/lib/booking";
import { adminPath } from "@/lib/session";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("usersTitle") };
}

const FILTERS = ["pending", "active", "suspended", "refused", "all"] as const;

export default async function AdminUsers({ searchParams }: PageProps<"/console/utilisateurs">) {
  const t = await getTranslations("admin");
  const tp = await getTranslations("profile");
  const format = await getFormatter();
  const now = nowMs();
  const sp = await searchParams;
  const filter = (FILTERS as readonly string[]).includes(String(sp.filtre)) ? (String(sp.filtre) as (typeof FILTERS)[number]) : "pending";
  const db = await getDb();
  const rows = await db.query.users.findMany({
    where: filter === "all" ? ne(users.role, "admin") : and(ne(users.role, "admin"), eq(users.status, filter)),
    orderBy: desc(users.createdAt),
    limit: 200,
  });
  const visible = rows.filter((u) => u.status !== "email_pending" || filter === "all");
  const geo = await loadGeo(db);
  const cname = (id: number) => geo.communes.find((c) => c.id === id)?.name ?? "";
  const allRoutes = await db.select().from(routes).where(eq(routes.active, true));
  const lines = allRoutes.map((r) => ({ id: r.id, label: `${r.code} · ${cname(r.originCommuneId)} ↔ ${cname(r.destCommuneId)}` }));
  const assignments = await db.select().from(driverAssignments).where(eq(driverAssignments.active, true));
  const base = adminPath();
  return (
    <>
      <PageHeader title={t("usersTitle")} subtitle={t("usersSubtitle")} icon={<Users className="size-5" />} />
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link key={f} href={`${base}/utilisateurs?filtre=${f}`} className={cn("rounded-full border px-3 py-1.5 text-sm font-medium", f === filter ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-surface-2")}>
            {t(`filter.${f}`)}
          </Link>
        ))}
      </div>
      {visible.length === 0 ? (
        <Empty text={t("noUsers")} />
      ) : (
        <div className="space-y-3">
          {visible.map((u) => {
            const a = assignments.find((x) => x.driverId === u.id);
            const line = a ? allRoutes.find((r) => r.id === a.routeId) : null;
            return (
              <Card key={u.id} className="flex flex-col gap-3 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{u.name}</p>
                  <span className="text-sm text-muted" dir="ltr">
                    {u.email}
                  </span>
                  <Badge tone={u.role === "driver" ? "success" : "neutral"}>{tp(`roles.${u.role}`)}</Badge>
                  {u.wantsDriver && <Badge tone="warning">{t("wantsDriver")}</Badge>}
                  {u.role === "driver" && <Badge tone={line ? "primary" : "warning"}>{line ? t("currentRoute", { code: line.code }) : t("noRoute")}</Badge>}
                  {u.demo && <Badge>demo</Badge>}
                  <span className="ms-auto text-xs text-muted">{t("registered", { date: format.relativeTime(u.createdAt, now) })}</span>
                </div>
                {u.refusalReason && <p className="text-xs text-danger">{u.refusalReason}</p>}
                <UserActions userId={u.id} status={u.status} role={u.role} wantsDriver={u.wantsDriver} lines={lines} />
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
