import "server-only";
import { createTranslator } from "next-intl";
import fr from "../../messages/fr.json";
import en from "../../messages/en.json";
import ar from "../../messages/ar.json";
import { isLocale, type Locale } from "@/i18n/config";
import { TIME_ZONE } from "./time";

const all = { fr, en, ar } as const;

/** Traducteur utilisable hors d'une page (e-mails, notifications envoyées par le serveur) */
export function translator(locale: string | null | undefined) {
  const l: Locale = isLocale(locale) ? locale : "fr";
  return createTranslator({ locale: l, messages: all[l], timeZone: TIME_ZONE });
}

export function safeLocale(locale: string | null | undefined): Locale {
  return isLocale(locale) ? locale : "fr";
}
