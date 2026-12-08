import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";
import { DEMO_DRIVER_EMAIL, DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/db/seed";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("loginTitle") };
}

export default async function LoginPage() {
  const t = await getTranslations("auth");
  const demo = process.env.DEMO_DATA !== "false" ? { passenger: DEMO_EMAIL, driver: DEMO_DRIVER_EMAIL, password: DEMO_PASSWORD } : null;
  return (
    <AuthCard title={t("loginTitle")} subtitle={t("loginSubtitle")}>
      <Suspense>
        <LoginForm demo={demo} />
      </Suspense>
    </AuthCard>
  );
}
