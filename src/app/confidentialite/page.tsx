import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ShieldCheck } from "lucide-react";
import { Card, PageHeader } from "@/components/ui";
import { CONTACT_EMAIL } from "@/components/layout/footer";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("privacy");
  return { title: t("title") };
}

/** Politique de confidentialité (loi n° 18-07 du 10 juin 2018 modifiée par la loi n° 25-11 du 24 juillet 2025) */
export default async function PrivacyPage() {
  const t = await getTranslations("privacy");
  const sections = t.raw("sections") as { title: string; text: string }[];
  return (
    <div className="mx-auto max-w-3xl px-3 py-6 sm:px-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} icon={<ShieldCheck className="size-5" />} />
      <div className="space-y-4">
        {sections.map((s) => (
          <Card key={s.title}>
            <h2 className="mb-2 font-bold">{s.title}</h2>
            <p className="whitespace-pre-line text-sm text-muted">{s.text.replace("{email}", CONTACT_EMAIL)}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
