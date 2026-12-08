import type { Metadata } from "next";
import { nowMs } from "@/lib/time";
import { desc } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { Megaphone } from "lucide-react";
import { Card, LineBadge, PageHeader } from "@/components/ui";
import { AnnouncementForm } from "@/components/admin/announcement-form";
import { getDb } from "@/lib/db";
import { announcements } from "@/lib/db/schema";
import { liveSnapshot } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("announcementsTitle") };
}

export default async function AdminAnnouncements() {
  const t = await getTranslations("admin");
  const format = await getFormatter();
  const now = nowMs();
  const db = await getDb();
  const { network } = await liveSnapshot();
  const history = await db.select().from(announcements).orderBy(desc(announcements.createdAt)).limit(20);
  return (
    <>
      <PageHeader title={t("announcementsTitle")} subtitle={t("announcementsSubtitle")} icon={<Megaphone className="size-5" />} />
      <div className="grid gap-5 xl:grid-cols-2">
        <AnnouncementForm lines={network.lines.map((l) => ({ id: l.id, code: l.code, color: l.color, name: l.name }))} />
        <Card>
          <h2 className="mb-3 font-semibold">{t("annHistory")}</h2>
          <ul className="space-y-3">
            {history.map((a) => (
              <li key={a.id} className="rounded-2xl border border-border p-3">
                <div className="mb-1 flex flex-wrap items-center gap-1.5">
                  {(JSON.parse(a.lineIds) as string[]).map((id) => {
                    const l = network.lines.find((x) => x.id === id);
                    return l ? <LineBadge key={id} code={l.code} color={l.color} /> : null;
                  })}
                  <span className="ms-auto text-xs text-muted">{format.relativeTime(a.createdAt, now)}</span>
                </div>
                <p className="font-semibold">{a.title}</p>
                <p className="text-sm text-muted">{a.body}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
