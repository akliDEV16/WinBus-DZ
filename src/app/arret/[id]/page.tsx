import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import QRCode from "qrcode";
import { MonitorPlay } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { StopBoard } from "@/components/network/stop-board";
import { liveSnapshot, recentPassages } from "@/lib/data";
import { arrivalsAtStop, stopName } from "@/lib/network";
import { appUrl } from "@/lib/mail";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/arret/[id]">): Promise<Metadata> {
  const { id } = await params;
  const { network } = await liveSnapshot();
  const stop = network.stops.find((s) => s.id === id);
  const t = await getTranslations("board");
  return { title: stop ? `${t("title")} · ${stopName(stop, await getLocale())}` : t("notFound") };
}

export default async function StopPage({ params }: PageProps<"/arret/[id]">) {
  const { id } = await params;
  const t = await getTranslations("board");
  const snap = await liveSnapshot();
  const stop = snap.network.stops.find((s) => s.id === id);
  if (!stop) notFound();
  const arrivals = arrivalsAtStop(snap.network, id, snap.delays, snap.buses, snap.now, 3).slice(0, 12);
  const qr = await QRCode.toDataURL(`${appUrl()}/arret/${id}`, { margin: 1, width: 360, color: { dark: "#0b1b3a", light: "#ffffff" } });
  return (
    <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6">
      <PageHeader title={stopName(stop, await getLocale())} subtitle={t("qrHint")} icon={<MonitorPlay className="size-5" />} />
      <StopBoard stop={stop} network={snap.network} initial={arrivals} initialNow={snap.now} qr={qr} initialPassages={await recentPassages(id)} />
    </div>
  );
}
