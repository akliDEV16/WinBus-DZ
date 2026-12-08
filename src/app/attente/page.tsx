import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Hourglass } from "lucide-react";
import { AuthCard } from "@/components/auth/auth-card";
import { buttonClasses } from "@/components/ui";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("pendingTitle") };
}

/** Compte vérifié mais pas encore validé par l'administrateur */
export default async function PendingPage() {
  const t = await getTranslations("auth");
  const tn = await getTranslations("notFound");
  const user = await getSessionUser();
  if (user?.status === "active") redirect(user.role === "driver" ? "/espace/chauffeur" : "/espace");
  return (
    <AuthCard title={t("pendingTitle")}>
      <div className="space-y-5 text-center">
        <div className="mx-auto grid size-16 animate-float place-items-center rounded-full bg-primary/10 text-primary">
          <Hourglass className="size-8" aria-hidden />
        </div>
        <p className="text-sm text-muted">{t("pendingText")}</p>
        <Link href="/attente" className={buttonClasses("outline", "md", "w-full")}>
          {t("pendingCheck")}
        </Link>
        <Link href="/" className="block text-sm font-semibold text-primary hover:underline">
          {tn("home")}
        </Link>
      </div>
    </AuthCard>
  );
}
