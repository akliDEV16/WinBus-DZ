import "server-only";
import { and, eq, inArray, ne } from "drizzle-orm";
import type { Db } from "./db";
import { favorites, notifications, sentAlerts, users, type User } from "./db/schema";
import { appUrl, emailLayout, sendMail } from "./mail";
import { sendPush } from "./push";
import { translator } from "./i18n-server";

type Message = (t: ReturnType<typeof translator>, user: User) => { title: string; body: string };

/**
 * Envoie une notification à des utilisateurs, chacun dans sa langue :
 * cloche dans l'application + push sur le téléphone + e-mail (si demandé et autorisé).
 */
export async function notifyUsers(db: Db, recipients: User[], kind: string, message: Message, opts: { link?: string; email?: boolean } = {}) {
  if (!recipients.length) return;
  const now = Date.now();
  const rows = recipients.map((u) => ({ user: u, ...message(translator(u.locale), u) }));
  await db.insert(notifications).values(rows.map((r) => ({ userId: r.user.id, kind, title: r.title, body: r.body, link: opts.link ?? null, createdAt: now })));
  // Push : on regroupe par langue
  await Promise.all(
    rows
      .filter((r) => r.user.notifyPush)
      .map((r) => sendPush(db, [r.user.id], { title: r.title, body: r.body, link: opts.link })),
  );
  if (opts.email) {
    await Promise.all(
      rows
        .filter((r) => r.user.notifyEmail && !r.user.demo)
        .map((r) => {
          const t = translator(r.user.locale);
          const html = emailLayout({
            locale: r.user.locale,
            title: r.title,
            paragraphs: [r.body],
            button: { label: t("emails.open"), href: appUrl() + (opts.link ?? "/espace") },
            footer: t("emails.footer"),
          });
          return sendMail(r.user.email, t("emails.alertSubject", { title: r.title }), html);
        }),
    );
  }
}

export async function notifyAdmins(db: Db, kind: string, message: Message, opts: { link?: string; email?: boolean } = {}) {
  const admins = await db.query.users.findMany({ where: and(eq(users.role, "admin"), eq(users.status, "active")) });
  await notifyUsers(db, admins, kind, message, opts);
}

/** Voyageurs qui suivent une ligne (sauf l'auteur du signalement) */
export async function lineFollowers(db: Db, lineId: string, exceptUserId?: number | null): Promise<User[]> {
  const favs = await db.select({ userId: favorites.userId }).from(favorites).where(eq(favorites.lineId, lineId));
  const ids = favs.map((f) => f.userId).filter((id) => id !== exceptUserId);
  if (!ids.length) return [];
  return db.query.users.findMany({ where: and(inArray(users.id, ids), eq(users.status, "active"), ne(users.role, "admin")) });
}

/** Retourne true la première fois qu'on voit cette clé (évite les alertes en double) */
export async function onceOnly(db: Db, key: string): Promise<boolean> {
  const inserted = await db.insert(sentAlerts).values({ key, createdAt: Date.now() }).onConflictDoNothing().returning({ id: sentAlerts.id });
  return inserted.length > 0;
}
