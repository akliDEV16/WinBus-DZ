export const locales = ["fr", "en", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "fr";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

export function isRtl(locale: string): boolean {
  return locale === "ar";
}

/** Langue utilisée pour les dates et nombres (chiffres latins aussi en arabe, comme en Algérie) */
export function intlLocale(locale: string): string {
  if (locale === "ar") return "ar-DZ-u-nu-latn";
  if (locale === "en") return "en-GB";
  return "fr-DZ";
}
