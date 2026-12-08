import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { QrCode } from "lucide-react";
import { Alert, PageHeader } from "@/components/ui";
import { TicketScanner } from "@/components/space/ticket-scanner";
import { requireUser } from "@/lib/auth";
import { activeAssignment } from "@/lib/booking";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("driver");
  return { title: t("scanTitle") };
}

export default async function ScannerPage() {
  const user = await requireUser();
  if (!user) redirect("/connexion");
  if (user.role !== "driver") redirect("/espace");
  const t = await getTranslations("driver");
  const a = await activeAssignment(user.id);
  return (
    <>
      <PageHeader title={t("scanTitle")} subtitle={a ? `${a.route.code}` : undefined} icon={<QrCode className="size-5" />} />
      {a ? <TicketScanner /> : <Alert tone="warning">{t("noAssignment")}</Alert>}
    </>
  );
}
