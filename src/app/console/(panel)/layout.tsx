import { notFound } from "next/navigation";
import { count, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { adminPath } from "@/lib/session";
import { getDb } from "@/lib/db";
import { messages, reviews, users } from "@/lib/db/schema";
import { AdminNav } from "@/components/admin/admin-nav";

export const dynamic = "force-dynamic";

export const metadata = { robots: { index: false, follow: false } };

/** Espace d'administration : rôle admin + double authentification vérifiés côté serveur */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  if (!admin) notFound();
  const db = await getDb();
  const [[pending], [unread], [toModerate]] = await Promise.all([
    db.select({ n: count() }).from(users).where(eq(users.status, "pending")),
    db.select({ n: count() }).from(messages).where(eq(messages.read, false)),
    db.select({ n: count() }).from(reviews).where(eq(reviews.status, "pending")),
  ]);
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-3 py-6 sm:px-6 lg:grid-cols-[230px_1fr]">
      <AdminNav base={adminPath()} counts={{ users: pending?.n ?? 0, messages: unread?.n ?? 0, reviews: toModerate?.n ?? 0 }} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
