import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { AuthCard } from "@/components/auth/auth-card";
import { SignupForm } from "@/components/auth/signup-form";
import { liveSnapshot } from "@/lib/data";
import { stopName } from "@/lib/network";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("signupTitle") };
}

export default async function SignupPage() {
  const t = await getTranslations("auth");
  const locale = await getLocale();
  const { network } = await liveSnapshot();
  const stops = network.stops.map((s) => ({ id: s.id, name: stopName(s, locale) })).sort((a, b) => a.name.localeCompare(b.name, locale));
  return (
    <AuthCard title={t("signupTitle")} subtitle={t("signupSubtitle")}>
      <SignupForm stops={stops} />
    </AuthCard>
  );
}
