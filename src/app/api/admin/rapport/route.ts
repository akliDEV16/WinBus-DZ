import { generateText } from "ai";
import { fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { aiConfigured, aiModel } from "@/lib/ai";
import { computeStats, fallbackSummary } from "@/lib/report-stats";
import { safeLocale } from "@/lib/i18n-server";

export const maxDuration = 30;

/** Rapport intelligent : statistiques 7 jours + résumé rédigé par l'IA (lu à voix haute côté navigateur) */
export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail(403, "forbidden");
  const params = new URL(request.url).searchParams;
  const locale = safeLocale(params.get("locale"));
  const stats = await computeStats();
  // Étape 1 : le rapport chiffré seul. Étape 2 (summary=1) : le résumé IA dans la langue choisie
  if (params.get("summary") !== "1") return ok({ stats, summary: null, source: null });
  let summary = fallbackSummary(stats, locale);
  let source: "ai" | "local" = "local";
  if (aiConfigured()) {
    try {
      const { text } = await generateText({
        model: aiModel(),
        instructions: `Tu es analyste du transport urbain à Tizi Ouzou. Rédige un résumé de 5 phrases maximum, en ${locale === "ar" ? "arabe" : locale === "en" ? "anglais" : "français"}, destiné à la Direction des transports : situation générale, ligne la plus en retard, ligne la plus chargée, heures de pointe, 2 recommandations concrètes. Pas de titre, pas de liste, pas de markdown. Utilise uniquement les chiffres fournis.`,
        prompt: JSON.stringify(stats),
        maxOutputTokens: 400,
        abortSignal: AbortSignal.timeout(20000),
      });
      if (text.trim()) {
        summary = text.trim();
        source = "ai";
      }
    } catch (error) {
      console.error("Résumé IA indisponible", error);
    }
  }
  return ok({ stats, summary, source });
}
