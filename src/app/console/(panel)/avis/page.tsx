import type { Metadata } from "next";
import { nowMs } from "@/lib/time";
import { desc, eq } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { Star } from "lucide-react";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import { ReviewActions } from "@/components/admin/review-actions";
import { getDb } from "@/lib/db";
import { reviews, users } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("reviewsTitle") };
}

export default async function AdminReviews() {
  const t = await getTranslations("admin");
  const format = await getFormatter();
  const now = nowMs();
  const db = await getDb();
  const rows = await db.select({ r: reviews, name: users.name }).from(reviews).innerJoin(users, eq(users.id, reviews.userId)).orderBy(desc(reviews.createdAt)).limit(100);
  return (
    <>
      <PageHeader title={t("reviewsTitle")} subtitle={t("reviewsSubtitle")} icon={<Star className="size-5" />} />
      {rows.length === 0 ? (
        <Empty text={t("noReviews")} />
      ) : (
        <div className="space-y-3">
          {rows.map(({ r, name }) => (
            <Card key={r.id} className="space-y-2 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">{name}</p>
                <span className="text-warning" aria-label={`${r.rating}/5`}>
                  {"★".repeat(r.rating)}
                  <span className="text-border">{"★".repeat(5 - r.rating)}</span>
                </span>
                <Badge tone={r.status === "approved" ? "success" : r.status === "rejected" ? "danger" : "warning"}>{t(`statusLabel.${r.status}`)}</Badge>
                <span className="ms-auto text-xs text-muted">{format.relativeTime(r.createdAt, now)}</span>
              </div>
              <p className="text-sm">{r.comment}</p>
              <ReviewActions id={r.id} status={r.status} />
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
