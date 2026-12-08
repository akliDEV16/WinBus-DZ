import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Siren } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { ReportCenter } from "@/components/space/report-center";
import { requireUser } from "@/lib/auth";
import { liveSnapshot, recentReports } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("report");
  return { title: t("title") };
}

export default async function ReportPage() {
  const user = await requireUser();
  if (!user) redirect("/connexion");
  if (user.role === "driver") redirect("/espace/chauffeur");
  const t = await getTranslations("report");
  const { network, now } = await liveSnapshot();
  const reports = await recentReports(25);
  return (
    <>
      <PageHeader title={t("title")} subtitle={t("subtitle")} icon={<Siren className="size-5" />} />
      <ReportCenter network={network} initialReports={reports} userId={user.id} initialNow={now} />
    </>
  );
}
