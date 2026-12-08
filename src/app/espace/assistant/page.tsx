import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { Mic } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { AssistantChat } from "@/components/space/assistant-chat";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("assistant");
  return { title: t("title") };
}

export default async function AssistantPage() {
  const user = await getSessionUser();
  if (user?.role === "driver") redirect("/espace/chauffeur");
  const t = await getTranslations("assistant");
  return (
    <>
      <PageHeader title={t("title")} subtitle={t("subtitle")} icon={<Mic className="size-5" />} />
      <AssistantChat />
    </>
  );
}
