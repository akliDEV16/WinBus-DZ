import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { Bell } from "lucide-react";
import { Card, Empty, PageHeader } from "@/components/ui";
import { PushToggle } from "@/components/space/push-toggle";
import { MarkAllRead } from "@/components/space/mark-all-read";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { adminPath } from "@/lib/session";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notifications");
  return { title: t("title") };
}

export default async function NotificationsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");
  const t = await getTranslations("notifications");
  const format = await getFormatter();
  const db = await getDb();
  const rows = await db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(60);
  const unread = rows.filter((n) => !n.read).length;
  const linkFor = (link: string | null) => {
    if (!link) return null;
    if (link.startsWith("/console")) return user.role === "admin" && user.mfa ? adminPath() + link.slice("/console".length) : null;
    return link;
  };
  return (
    <>
      <PageHeader title={t("title")} subtitle={t("unread", { count: unread })} icon={<Bell className="size-5" />} actions={unread > 0 ? <MarkAllRead /> : null} />
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Card className="p-0">
          {rows.length === 0 ? (
            <div className="p-5">
              <Empty text={t("empty")} />
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {rows.map((n) => {
                const href = linkFor(n.link);
                const body = (
                  <div className={cn("flex gap-3 px-5 py-4", !n.read && "bg-primary/5")}>
                    <span className={cn("mt-2 size-2 shrink-0 rounded-full", n.read ? "bg-border" : "bg-primary")} aria-hidden />
                    <div>
                      <p className="font-semibold">{n.title}</p>
                      <p className="text-sm text-muted">{n.body}</p>
                      <p className="mt-1 text-xs text-muted">{format.dateTime(n.createdAt, { dateStyle: "medium", timeStyle: "short" })}</p>
                    </div>
                  </div>
                );
                return <li key={n.id}>{href ? <Link href={href} className="block hover:bg-surface-2">{body}</Link> : body}</li>;
              })}
            </ul>
          )}
        </Card>
        <Card className="h-fit">
          <PushToggle vapidKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null} />
        </Card>
      </div>
    </>
  );
}
