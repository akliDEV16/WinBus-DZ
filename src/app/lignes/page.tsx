import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { Bus } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { LinesView } from "@/components/network/lines-view";
import { liveSnapshot } from "@/lib/data";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { favorites } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("lines");
  return { title: t("title"), description: t("subtitle") };
}

export default async function LinesPage() {
  const t = await getTranslations("lines");
  const snap = await liveSnapshot();
  const user = await requireUser();
  let followed: string[] = [];
  if (user) {
    const db = await getDb();
    followed = (await db.select({ lineId: favorites.lineId }).from(favorites).where(eq(favorites.userId, user.id))).map((f) => f.lineId);
  }
  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} icon={<Bus className="size-5" />} />
      <LinesView network={snap.network} profiles={snap.profiles} states={snap.states} now={snap.now} followed={followed} loggedIn={Boolean(user)} />
    </div>
  );
}
