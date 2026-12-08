import type { Metadata } from "next";
import QRCode from "qrcode";
import { getTranslations } from "next-intl/server";
import { Bus } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { NetworkEditor } from "@/components/admin/network-editor";
import { liveSnapshot } from "@/lib/data";
import { appUrl } from "@/lib/mail";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("networkTitle") };
}

export default async function AdminNetwork() {
  const t = await getTranslations("admin");
  const { network } = await liveSnapshot(true);
  const qrs = await Promise.all(network.stops.map(async (s) => ({ id: s.id, qr: await QRCode.toDataURL(`${appUrl()}/arret/${s.id}`, { margin: 1, width: 240 }) })));
  return (
    <>
      <PageHeader title={t("networkTitle")} subtitle={t("networkSubtitle")} icon={<Bus className="size-5" />} />
      <NetworkEditor network={network} qrs={qrs} />
    </>
  );
}
