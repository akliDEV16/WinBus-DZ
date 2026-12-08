import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { MessageSquare } from "lucide-react";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import { MessageActions } from "@/components/admin/message-actions";
import { getDb } from "@/lib/db";
import { messages } from "@/lib/db/schema";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("messagesTitle") };
}

export default async function AdminMessages() {
  const t = await getTranslations("admin");
  const tc = await getTranslations("contact");
  const format = await getFormatter();
  const db = await getDb();
  const rows = await db.select().from(messages).orderBy(desc(messages.createdAt)).limit(100);
  return (
    <>
      <PageHeader title={t("messagesTitle")} subtitle={t("messagesSubtitle")} icon={<MessageSquare className="size-5" />} />
      {rows.length === 0 ? (
        <Empty text={t("noMessages")} />
      ) : (
        <div className="space-y-3">
          {rows.map((m) => (
            <Card key={m.id} className={cn("space-y-2 p-4", !m.read && "border-primary/40")}>
              <div className="flex flex-wrap items-center gap-2">
                {!m.read && <Badge tone="danger">{t("unreadBadge")}</Badge>}
                <Badge tone="primary">{tc(`categories.${m.category}`)}</Badge>
                <p className="font-semibold">{m.subject}</p>
                <span className="ms-auto text-xs text-muted">{format.dateTime(m.createdAt, { dateStyle: "medium", timeStyle: "short" })}</span>
              </div>
              <p className="text-sm text-muted">
                {m.name} · <span dir="ltr">{m.email}</span>
              </p>
              <p className="whitespace-pre-line text-sm">{m.body}</p>
              <MessageActions id={m.id} read={m.read} email={m.email} subject={m.subject} />
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
