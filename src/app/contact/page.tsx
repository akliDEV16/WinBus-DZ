import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Card, PageHeader } from "@/components/ui";
import { ContactForm } from "@/components/contact-form";
import { CONTACT_EMAIL, CONTACT_PHONE } from "@/components/layout/footer";
import { getSessionUser } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("contact");
  return { title: t("title"), description: t("subtitle") };
}

export default async function ContactPage() {
  const t = await getTranslations("contact");
  const user = await getSessionUser();
  return (
    <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} icon={<MessageCircle className="size-5" />} />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <Card className="p-6">
          <ContactForm defaultName={user?.name} defaultEmail={user?.email} />
        </Card>
        <Card className="h-fit space-y-4 p-6">
          <h2 className="font-semibold">{t("infoTitle")}</h2>
          <p className="flex items-start gap-3 text-sm">
            <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            {t("address")}
          </p>
          <p className="flex items-center gap-3 text-sm">
            <Phone className="size-4 shrink-0 text-primary" aria-hidden />
            <a href={`tel:${CONTACT_PHONE.replace(/\s/g, "")}`} className="hover:text-primary" dir="ltr">
              {CONTACT_PHONE}
            </a>
          </p>
          <p className="flex items-center gap-3 text-sm">
            <Mail className="size-4 shrink-0 text-primary" aria-hidden />
            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-primary">
              {CONTACT_EMAIL}
            </a>
          </p>
        </Card>
      </div>
    </div>
  );
}
