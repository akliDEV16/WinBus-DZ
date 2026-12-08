import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AuthCard } from "@/components/auth/auth-card";
import { VerifyForm } from "@/components/auth/verify-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("verifyTitle") };
}

export default async function VerifyPage() {
  const t = await getTranslations("auth");
  return (
    <AuthCard title={t("verifyTitle")}>
      <Suspense>
        <VerifyForm />
      </Suspense>
    </AuthCard>
  );
}
