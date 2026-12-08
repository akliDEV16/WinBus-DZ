import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Globe2 } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { GeoManager } from "@/components/admin/geo-manager";
import { loadGeo } from "@/lib/booking";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("geoTitle") };
}

export default async function AdminGeo() {
  const t = await getTranslations("admin");
  return (
    <>
      <PageHeader title={t("geoTitle")} subtitle={t("geoSubtitle")} icon={<Globe2 className="size-5" />} />
      <GeoManager geo={await loadGeo()} />
    </>
  );
}
