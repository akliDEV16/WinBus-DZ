import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { SteeringWheel } from "lucide-react";
import { Alert, PageHeader } from "@/components/ui";
import { DriverConsole } from "@/components/space/driver-console";
import { requireUser } from "@/lib/auth";
import { liveSnapshot } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("driver");
  return { title: t("title") };
}

export default async function DriverPage() {
  const user = await requireUser();
  if (!user) redirect("/connexion");
  const t = await getTranslations("driver");
  const { network } = await liveSnapshot();
  return (
    <>
      <PageHeader title={t("title")} subtitle={t("subtitle")} icon={<SteeringWheel className="size-5" />} />
      {user.role === "driver" ? <DriverConsole network={network} assignedLineId={user.assignedLineId} /> : <Alert tone="warning">{t("notDriver")}</Alert>}
    </>
  );
}
