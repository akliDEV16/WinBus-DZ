import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { Star } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { LinesView } from "@/components/network/lines-view";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { favorites } from "@/lib/db/schema";
import { liveSnapshot } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("myLines");
  return { title: t("title") };
}

/** Mes lignes : celles que je suis apparaissent en premier, les autres ensuite */
export default async function MyLinesPage() {
  const user = await requireUser();
  if (!user) redirect("/connexion");
  const t = await getTranslations("myLines");
  const db = await getDb();
  const snap = await liveSnapshot();
  const followed = (await db.select({ lineId: favorites.lineId }).from(favorites).where(eq(favorites.userId, user.id))).map((f) => f.lineId);
  const network = { ...snap.network, lines: [...snap.network.lines].sort((a, b) => Number(followed.includes(b.id)) - Number(followed.includes(a.id))) };
  return (
    <>
      <PageHeader title={t("title")} subtitle={followed.length ? t("subtitle") : t("empty")} icon={<Star className="size-5" />} />
      <LinesView network={network} profiles={snap.profiles} states={snap.states} now={snap.now} followed={followed} loggedIn />
    </>
  );
}
