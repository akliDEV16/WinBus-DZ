import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Bus } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { LinesView } from "@/components/network/lines-view";
import { liveSnapshot } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("lines");
  return { title: t("title"), description: t("subtitle") };
}

export default async function LinesPage() {
  const t = await getTranslations("lines");
  const snap = await liveSnapshot();
  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} icon={<Bus className="size-5" />} />
      <LinesView network={snap.network} profiles={snap.profiles} states={snap.states} now={snap.now} />
    </div>
  );
}
