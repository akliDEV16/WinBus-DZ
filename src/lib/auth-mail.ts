import "server-only";
import { z } from "zod";
import { appUrl, emailLayout, mayShowCode, sendMail } from "./mail";
import { translator } from "./i18n-server";
import type { CodePurpose } from "./otp";

/** Envoie un code à 6 chiffres par e-mail. Renvoie le code à afficher seulement en mode démo. */
export async function sendCodeEmail(to: string, name: string, locale: string, purpose: CodePurpose, code: string): Promise<{ demoCode?: string }> {
  const t = translator(locale);
  const map = {
    verify: { subject: t("emails.verifySubject", { code }), title: t("emails.verifyTitle"), text: t("emails.verifyText", { name }) },
    reset: { subject: t("emails.resetSubject"), title: t("emails.resetTitle"), text: t("emails.resetText") },
    admin2fa: { subject: t("emails.adminSubject"), title: t("emails.adminTitle"), text: t("emails.adminText") },
  }[purpose];
  const html = emailLayout({ locale, title: map.title, paragraphs: [map.text], code, footer: t("emails.footer") });
  const sent = await sendMail(to, map.subject, html);
  return mayShowCode(sent) ? { demoCode: code } : {};
}

/** E-mail « compte accepté / refusé / suspendu » */
export async function sendDecisionEmail(to: string, name: string, locale: string, decision: "accepted" | "accepted_driver" | "refused" | "suspended", extra: { reason?: string; line?: string } = {}) {
  const t = translator(locale);
  const reason = extra.reason || "—";
  const content = {
    accepted: { subject: t("emails.acceptedSubject"), title: t("emails.acceptedTitle"), text: t("emails.acceptedText", { name }), button: true },
    accepted_driver: { subject: t("emails.acceptedSubject"), title: t("emails.acceptedTitle"), text: t("emails.acceptedDriverText", { name, line: extra.line ?? "" }), button: true },
    refused: { subject: t("emails.refusedSubject"), title: t("emails.refusedTitle"), text: t("emails.refusedText", { name, reason }), button: false },
    suspended: { subject: t("emails.suspendedSubject"), title: t("emails.suspendedSubject"), text: t("emails.suspendedText", { name, reason }), button: false },
  }[decision];
  const html = emailLayout({
    locale,
    title: content.title,
    paragraphs: [content.text],
    button: content.button ? { label: t("emails.login"), href: `${appUrl()}/connexion` } : undefined,
    footer: t("emails.footer"),
  });
  return sendMail(to, content.subject, html);
}

export const emailSchema = z.string().trim().toLowerCase().email().max(120);
export const passwordSchema = z
  .string()
  .min(8)
  .max(100)
  .regex(/[A-Za-z]/)
  .regex(/[0-9]/);
export const codeSchema = z.string().trim().regex(/^\d{6}$/);
