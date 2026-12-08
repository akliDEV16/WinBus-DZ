import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Route } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { RoutePlanner } from "@/components/network/route-planner";
import { liveSnapshot } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("route");
  return { title: t("title"), description: t("subtitle") };
}

export default async function RoutePage({ searchParams }: PageProps<"/itineraire">) {
  const t = await getTranslations("route");
  const { network } = await liveSnapshot();
  const sp = await searchParams;
  const from = typeof sp.depart === "string" ? sp.depart : null;
  const to = typeof sp.arrivee === "string" ? sp.arrivee : null;
  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} icon={<Route className="size-5" />} />
      <RoutePlanner initialNetwork={network} initialFrom={from} initialTo={to} />
    </div>
  );
}
