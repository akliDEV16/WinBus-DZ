import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { Route } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { RoutesManager } from "@/components/admin/routes-manager";
import { loadGeo, toRouteView } from "@/lib/booking";
import { getDb } from "@/lib/db";
import { driverAssignments, routes, users } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("routesTitle") };
}

export default async function AdminRoutes() {
  const t = await getTranslations("admin");
  const db = await getDb();
  const list = (await db.select().from(routes).orderBy(desc(routes.active), routes.code)).map(toRouteView);
  const a = await db.select({ routeId: driverAssignments.routeId, name: users.name }).from(driverAssignments).innerJoin(users, eq(users.id, driverAssignments.driverId)).where(eq(driverAssignments.active, true));
  const drivers: Record<number, string[]> = {};
  for (const x of a) (drivers[x.routeId] ??= []).push(x.name);
  return (
    <>
      <PageHeader title={t("routesTitle")} subtitle={t("routesSubtitle")} icon={<Route className="size-5" />} />
      <RoutesManager geo={await loadGeo(db)} routes={list} drivers={drivers} />
    </>
  );
}
