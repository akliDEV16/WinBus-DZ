/**
 * Heure algérienne : l'Algérie est toute l'année à UTC+1 (pas de changement d'heure).
 * On calcule tout avec ce décalage fixe pour que le serveur (Vercel est en UTC) et
 * le navigateur donnent exactement les mêmes heures.
 */
export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
export const DZ_OFFSET = HOUR;
export const TIME_ZONE = "Africa/Algiers";

/** Minutes écoulées depuis minuit (heure algérienne) */
export function minutesOfDay(ts: number): number {
  return Math.floor((((ts + DZ_OFFSET) % DAY) + DAY) % DAY / MINUTE);
}

/** Début de la journée (minuit, heure algérienne) contenant ts */
export function startOfDay(ts: number): number {
  return Math.floor((ts + DZ_OFFSET) / DAY) * DAY - DZ_OFFSET;
}

/** Numéro du jour (heure algérienne), utile pour les rythmes « un jour sur deux » */
export function dayNumber(ts: number): number {
  return Math.floor((ts + DZ_OFFSET) / DAY);
}

/** « 17h45 » à partir d'un nombre de minutes */
export function formatMinutes(m: number): string {
  const v = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`;
}

/** Heure actuelle (fonction séparée pour les rendus côté serveur) */
export function nowMs(): number {
  return Date.now();
}
