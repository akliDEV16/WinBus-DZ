import type { Metadata } from "next";
import { nowMs } from "@/lib/time";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { Star } from "lucide-react";
import { Card, Empty, PageHeader, buttonClasses } from "@/components/ui";
import { ReviewForm } from "@/components/review-form";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { reviews, users } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("reviews");
  return { title: t("title"), description: t("subtitle") };
}

export default async function ReviewsPage() {
  const t = await getTranslations("reviews");
  const format = await getFormatter();
  const now = nowMs();
  const user = await requireUser();
  const db = await getDb();
  const rows = await db
    .select({ id: reviews.id, rating: reviews.rating, comment: reviews.comment, createdAt: reviews.createdAt, name: users.name })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .where(eq(reviews.status, "approved"))
    .orderBy(desc(reviews.createdAt))
    .limit(50);
  const avg = rows.length ? Math.round((rows.reduce((s, r) => s + r.rating, 0) / rows.length) * 10) / 10 : 0;
  return (
    <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} icon={<Star className="size-5" />} />
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          {rows.length > 0 && <p className="text-sm font-semibold text-muted">{t("average", { value: avg, count: rows.length })}</p>}
          {rows.length === 0 ? (
            <Empty text={t("empty")} />
          ) : (
            rows.map((r) => (
              <Card key={r.id} className="p-4">
                <div className="mb-1 flex items-center gap-2">
                  <span className="grid size-9 place-items-center rounded-full bg-primary/10 font-bold text-primary">{r.name.slice(0, 1)}</span>
                  <p className="font-semibold">{r.name.split(" ")[0]}</p>
                  <span className="text-amber-400" aria-label={t("stars", { count: r.rating })}>
                    {"★".repeat(r.rating)}
                  </span>
                  <span className="ms-auto text-xs text-muted">{format.relativeTime(r.createdAt, now)}</span>
                </div>
                <p className="text-sm">{r.comment}</p>
              </Card>
            ))
          )}
        </div>
        <Card className="h-fit p-5">
          <h2 className="mb-3 font-semibold">{t("leave")}</h2>
          {user ? (
            <ReviewForm />
          ) : (
            <Link href="/connexion?next=/avis" className={buttonClasses("primary", "md", "w-full")}>
              {t("loginToReview")}
            </Link>
          )}
        </Card>
      </div>
    </div>
  );
}
