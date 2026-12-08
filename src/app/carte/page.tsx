import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Map } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { MapExplorer } from "@/components/network/map-explorer";
import { liveSnapshot } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("map");
  return { title: t("title"), description: t("subtitle") };
}

export default async function MapPage({ searchParams }: PageProps<"/carte">) {
  const t = await getTranslations("map");
  const { network } = await liveSnapshot();
  const sp = await searchParams;
  const stop = typeof sp.arret === "string" ? sp.arret : null;
  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} icon={<Map className="size-5" />} />
      <MapExplorer initialNetwork={network} initialStopId={stop} />
    </div>
  );
}
