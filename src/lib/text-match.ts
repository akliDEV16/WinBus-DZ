/**
 * Compréhension simple du texte (sans IA) : retrouve les arrêts, lignes et types de problème
 * cités dans une phrase en français, arabe, anglais ou darija. Sert de secours à l'IA.
 */
import type { Network } from "./network";

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’'`-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STOP_ALIASES: Record<string, string[]> = {
  bastos: ["bastos", "bibliotheque", "biblio", "باستوس", "المكتبة"],
  hasnaoua: ["hasnaoua", "hasnawa", "universite", "fac", "lfac", "l fac", "ummto", "university", "حسناوة", "الجامعة"],
  "oued-aissi": ["oued aissi", "oued aïssi", "wad aissi", "واد عيسي"],
  bouhinoun: ["bouhinoun", "gare", "gare routiere", "station", "lagare", "la gare", "بوهينون", "المحطة"],
  centre: ["centre", "centre ville", "mairie", "lvil", "la ville", "downtown", "town hall", "وسط المدينة", "البلدية"],
  chu: ["chu", "hopital", "sbitar", "sbitar", "hospital", "nedir", "المستشفى", "سبيطار"],
  "haute-ville": ["haute ville", "upper town", "المدينة العليا"],
  redjaouna: ["redjaouna", "redjawna", "rejaouna", "رجاونة"],
  "nouvelle-ville": ["nouvelle ville", "new town", "المدينة الجديدة"],
  stade: ["stade", "stadium", "1er novembre", "ملعب"],
  "2000-logements": ["2000 logements", "2000", "cite 2000", "2000 housing", "2000 مسكن"],
  "tala-allam": ["tala allam", "تالة علام"],
  ihesnaouene: ["ihesnaouene", "ihesnaoun", "إحسناون"],
  boukhalfa: ["boukhalfa", "بوخالفة"],
  dbk: ["draa ben khedda", "dbk", "draa", "ذراع بن خدة"],
};

/** Arrêts cités dans le texte, dans l'ordre d'apparition */
export function findStops(network: Network, text: string): string[] {
  const n = normalize(text);
  const hits: { id: string; pos: number }[] = [];
  for (const stop of network.stops) {
    const names = [stop.name.fr, stop.name.en, stop.name.ar, ...(STOP_ALIASES[stop.id] ?? [])].map(normalize);
    let best = -1;
    for (const name of names) {
      if (name.length < 3) continue;
      const pos = n.indexOf(name);
      if (pos !== -1 && (best === -1 || pos < best)) best = pos;
    }
    if (best !== -1) hits.push({ id: stop.id, pos: best });
  }
  return hits.sort((a, b) => a.pos - b.pos).map((h) => h.id).filter((id, i, arr) => arr.indexOf(id) === i);
}

/** Ligne citée (« ligne U », « bus 3 », « الخط 1 ») */
export function findLine(network: Network, text: string): string | null {
  const n = normalize(text);
  for (const line of network.lines) {
    const code = normalize(line.code);
    const re = new RegExp(`(ligne|line|bus|lbus|car|الخط|خط|kar)\\s*${code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\b|$)`, "i");
    if (re.test(n)) return line.id;
  }
  if (/universitaire|university|etudiant|students|jami3a/.test(n)) return network.lines.find((l) => l.code.toUpperCase() === "U")?.id ?? null;
  return null;
}

export function findType(text: string): "delay" | "crowded" | "breakdown" | "detour" | "stop_blocked" | null {
  const n = normalize(text);
  if (/panne|tomb|breakdown|broken|t3atal f triq|tetkasser|tkasser|معطل|عطب|طاح/.test(n)) return "breakdown";
  if (/bonde|plein|plein a craquer|crowded|full|3amer|amer|ma kach plassa|zham|زحمة|عامر|ممتلئ/.test(n)) return "crowded";
  if (/devi|detour|itineraire change|route change|بدل الطريق|تحويل/.test(n)) return "detour";
  if (/arret (ferme|inaccessible|bloque)|stop (closed|blocked)|محطة مغلقة/.test(n)) return "stop_blocked";
  if (/retard|late|delay|t3atal|ta3tal|mazal ma ja|ma jach|en retard|تأخر|تعطل|ماجاش|مازال/.test(n)) return "delay";
  return null;
}

export function findMinutes(text: string): number | null {
  const m = normalize(text).match(/(\d{1,2})\s*(min|minutes|mn|دقيقة|دقائق|dqayeq|d9ayek)/);
  return m ? Math.min(60, Number(m[1])) : null;
}
