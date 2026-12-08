import { getTranslations } from "next-intl/server";
import { WifiOff } from "lucide-react";

export const dynamic = "force-static";

export default async function OfflinePage() {
  const t = await getTranslations("pwa");
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <WifiOff className="size-14 text-primary" aria-hidden />
      <h1 className="text-2xl font-bold">{t("offlineTitle")}</h1>
      <p className="text-muted">{t("offlineText")}</p>
    </div>
  );
}
