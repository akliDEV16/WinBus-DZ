import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { Cpu } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { SensorsManager } from "@/components/admin/sensors-manager";
import { getDb } from "@/lib/db";
import { passages, sensors } from "@/lib/db/schema";
import { liveSnapshot } from "@/lib/data";
import { appUrl } from "@/lib/mail";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("sensorsTitle") };
}

export default async function AdminSensors() {
  const t = await getTranslations("admin");
  const db = await getDb();
  const { network } = await liveSnapshot();
  const list = await db.select().from(sensors).orderBy(desc(sensors.createdAt));
  const recent = await db.select().from(passages).orderBy(desc(passages.createdAt)).limit(60);
  const view = list.map((s) => ({
    id: s.id,
    name: s.name,
    stopId: s.stopId,
    lastSeenAt: s.lastSeenAt,
    passages: recent.filter((p) => p.sensorId === s.id).slice(0, 5).map((p) => ({ id: p.id, lineId: p.lineId, observedDelay: p.observedDelay, createdAt: p.createdAt, busTag: p.busTag })),
  }));
  return (
    <>
      <PageHeader title={t("sensorsTitle")} subtitle={t("sensorsSubtitle")} icon={<Cpu className="size-5" />} />
      <SensorsManager network={network} sensors={view} origin={appUrl()} />
    </>
  );
}
