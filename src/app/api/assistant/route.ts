import { generateText, isStepCount, tool } from "ai";
import { z } from "zod";
import { fail, ok, readJson } from "@/lib/api";
import { liveSnapshot } from "@/lib/data";
import { aiConfigured, aiModel } from "@/lib/ai";
import { describeArrivals, describeRoute, describeStatus, localAnswer } from "@/lib/assistant-tools";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { safeLocale } from "@/lib/i18n-server";
import { formatMinutes, minutesOfDay } from "@/lib/time";

export const maxDuration = 30;

const schema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(1500) }))
    .min(1)
    .max(16),
  locale: z.string().optional(),
});

/**
 * Assistant WinBus : un modèle de langage qui utilise de VRAIS outils (Dijkstra, prochains
 * passages, état des lignes). Il ne devine rien : il appelle l'outil puis reformule.
 * Sans clé IA, une réponse est calculée directement (la démonstration ne casse jamais).
 */
export async function POST(request: Request) {
  if (!rateLimit(`assistant:${clientIp(request)}`, 20, 5 * 60_000)) return fail(429, "too_many_requests");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const locale = safeLocale(body.locale);
  const snap = await liveSnapshot();
  const question = body.messages.at(-1)!.content;

  if (!aiConfigured()) return ok({ reply: localAnswer(snap, question, locale), source: "local" });

  const stopIds = snap.network.stops.map((s) => s.id) as [string, ...string[]];
  const lineIds = snap.network.lines.map((l) => l.id) as [string, ...string[]];
  try {
    const result = await generateText({
      model: aiModel(),
      instructions: `Tu es l'assistant de WinBus DZ, l'application des bus de Tizi Ouzou (Algérie).
Heure actuelle à Tizi Ouzou : ${formatMinutes(minutesOfDay(snap.now))}.
Réponds TOUJOURS dans la langue et le registre de la dernière question : français, anglais, arabe, ou darija algérienne (si on t'écrit en darija en lettres latines, réponds en darija en lettres latines). Langue de l'interface : ${locale}.
Utilise les outils pour toute question d'itinéraire, de prochain bus ou de retard. N'invente jamais d'horaire.
Réponses courtes (5 lignes maximum), claires, avec les numéros de ligne. Les bus sont simulés pour la démonstration, sauf ceux marqués GPS.
Arrêts (identifiant = nom) : ${snap.network.stops.map((s) => `${s.id} = ${s.name.fr} / ${s.name.ar}`).join(" ; ")}.
Lignes : ${snap.network.lines.map((l) => `${l.id} = ligne ${l.code} (${l.name})`).join(" ; ")}.
Si on te parle de « l'université » ou « la fac », c'est hasnaoua (ou oued-aissi si précisé). « La gare » = bouhinoun. « L'hôpital » = chu.`,
      messages: body.messages,
      tools: {
        itineraire: tool({
          description: "Calcule le trajet le plus rapide entre deux arrêts (algorithme de Dijkstra, retards en cours inclus).",
          inputSchema: z.object({ depart: z.enum(stopIds), arrivee: z.enum(stopIds) }),
          execute: async ({ depart, arrivee }) => describeRoute(snap, depart, arrivee, locale),
        }),
        prochains_bus: tool({
          description: "Donne les prochains passages de bus à un arrêt, éventuellement pour une seule ligne.",
          inputSchema: z.object({ arret: z.enum(stopIds), ligne: z.enum(lineIds).nullable().optional() }),
          execute: async ({ arret, ligne }) => describeArrivals(snap, arret, locale, ligne ?? null),
        }),
        etat_des_lignes: tool({
          description: "Donne l'état actuel de toutes les lignes : retards signalés ou prévus, pannes, bus bondés.",
          inputSchema: z.object({}),
          execute: async () => describeStatus(snap, locale),
        }),
      },
      stopWhen: isStepCount(4),
      maxOutputTokens: 500,
      abortSignal: AbortSignal.timeout(20000),
    });
    const reply = result.text.trim();
    return ok({ reply: reply || localAnswer(snap, question, locale), source: reply ? "ai" : "local" });
  } catch (error) {
    console.error("Assistant IA indisponible", error);
    return ok({ reply: localAnswer(snap, question, locale), source: "local" });
  }
}
