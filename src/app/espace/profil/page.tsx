import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { User } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { ProfileForm } from "@/components/space/profile-form";
import { getSessionUser, publicUser } from "@/lib/auth";
import { liveSnapshot } from "@/lib/data";
import { stopName } from "@/lib/network";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("profile");
  return { title: t("title") };
}

export default async function ProfilePage() {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");
  const t = await getTranslations("profile");
  const format = await getFormatter();
  const locale = await getLocale();
  const { network } = await liveSnapshot();
  const stops = network.stops.map((s) => ({ id: s.id, name: stopName(s, locale) })).sort((a, b) => a.name.localeCompare(b.name, locale));
  const line = network.lines.find((l) => l.id === user.assignedLineId);
  return (
    <>
      <PageHeader title={t("title")} subtitle={t("memberSince", { date: format.dateTime(user.createdAt, { dateStyle: "long" }) })} icon={<User className="size-5" />} />
      <ProfileForm user={publicUser(user)} stops={stops} lineName={line ? `${line.code} · ${line.name}` : null} />
    </>
  );
}
