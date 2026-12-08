import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthCard } from "@/components/auth/auth-card";
import { AdminLogin } from "@/components/admin/admin-login";
import { adminPath } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("adminTitle"), robots: { index: false, follow: false } };
}

export default async function AdminLoginPage() {
  const t = await getTranslations("auth");
  const ta = await getTranslations("admin");
  return (
    <AuthCard title={t("adminTitle")} subtitle={ta("loginSubtitle")}>
      <AdminLogin base={adminPath()} />
    </AuthCard>
  );
}
