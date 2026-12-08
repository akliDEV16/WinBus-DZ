import type { Metadata } from "next";
import { nowMs } from "@/lib/time";
import { desc, eq } from "drizzle-orm";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Siren } from "lucide-react";
import { Badge, Card, LineBadge, PageHeader } from "@/components/ui";
import { ToggleReport } from "@/components/admin/toggle-report";
import { getDb } from "@/lib/db";
import { reports, users } from "@/lib/db/schema";
import { liveSnapshot } from "@/lib/data";
import { stopName } from "@/lib/network";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("reportsTitle") };
}

export default async function AdminReports() {
  const t = await getTranslations("admin");
  const tr = await getTranslations("reportTypes");
  const trep = await getTranslations("report");
  const format = await getFormatter();
  const now = nowMs();
  const locale = await getLocale();
  const db = await getDb();
  const { network } = await liveSnapshot();
  const rows = await db
    .select({ r: reports, author: users.name, email: users.email, trust: users.trust })
    .from(reports)
    .leftJoin(users, eq(users.id, reports.userId))
    .orderBy(desc(reports.createdAt))
    .limit(80);
  return (
    <>
      <PageHeader title={t("reportsTitle")} subtitle={t("reportsSubtitle")} icon={<Siren className="size-5" />} />
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-surface-2 text-xs text-muted">
            <tr>
              <th className="px-3 py-2 text-start">{t("col.line")}</th>
              <th className="px-3 py-2 text-start">{trep("type")}</th>
              <th className="px-3 py-2 text-start">{trep("stop")}</th>
              <th className="px-3 py-2 text-start">{t("author")}</th>
              <th className="px-3 py-2 text-start">⏱</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ r, author, trust }) => {
              const line = network.lines.find((l) => l.id === r.lineId);
              const stop = network.stops.find((s) => s.id === r.stopId);
              return (
                <tr key={r.id} className={cn("border-t border-border", r.hidden && "opacity-50")}>
                  <td className="px-3 py-2">{line && <LineBadge code={line.code} color={line.color} />}</td>
                  <td className="px-3 py-2">
                    <span className="font-medium">{tr(r.type)}</span>
                    {r.delayMinutes ? <span className="text-warning"> +{r.delayMinutes} min</span> : null}
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {r.geoVerified && <Badge tone="success">{trep("verifiedBadge")}</Badge>}
                      {r.source === "driver" && <Badge tone="primary">{trep("driverBadge")}</Badge>}
                      {r.source === "voice" && <Badge>🎙️</Badge>}
                      {r.hidden && <Badge tone="danger">{t("hidden")}</Badge>}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-muted">{stop ? stopName(stop, locale) : "—"}</td>
                  <td className="px-3 py-2">
                    {author ?? "—"}
                    {trust !== null && <span className="block text-xs text-muted">★ {Number(trust).toFixed(2)}</span>}
                  </td>
                  <td className="px-3 py-2 text-xs text-muted">{format.relativeTime(r.createdAt, now)}</td>
                  <td className="px-3 py-2 text-end">
                    <ToggleReport id={r.id} hidden={r.hidden} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </>
  );
}
