import { generateText, Output } from "ai";
import { z } from "zod";
import { fail, ok, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { liveSnapshot } from "@/lib/data";
import { aiConfigured, aiModel } from "@/lib/ai";
import { findLine, findMinutes, findStops, findType } from "@/lib/text-match";
import { rateLimit } from "@/lib/rate-limit";

export const maxDuration = 30;

const schema = z.object({ text: z.string().trim().min(2).max(400) });
const output = z.object({
  lineId: z.string().nullable(),
  stopId: z.string().nullable(),
  type: z.enum(["delay", "crowded", "breakdown", "detour", "stop_blocked"]).nullable(),
  delayMinutes: z.number().int().min(1).max(60).nullable(),
});

/**
 * Signalement à la voix : la phrase dictée (français, arabe, darija…) est transformée
 * en signalement structuré (ligne, arrêt, type, retard). L'utilisateur confirme avant l'envoi.
 */
export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return fail(401, "unauthorized");
  if (!rateLimit(`voice:${user.id}`, 15, 10 * 60_000)) return fail(429, "too_many_requests");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const { network } = await liveSnapshot();

  // 1) Compréhension directe (rapide, sans IA)
  const stops = findStops(network, body.text);
  let result = {
    lineId: findLine(network, body.text),
    stopId: stops[0] ?? null,
    type: findType(body.text),
    delayMinutes: findMinutes(body.text),
  };
  // 2) L'IA complète ce qui manque
  if (aiConfigured() && (!result.lineId || !result.type)) {
    try {
      const { output: parsed } = await generateText({
        model: aiModel(),
        output: Output.object({ schema: output }),
        instructions: `Tu transformes une phrase de voyageur (français, arabe, anglais ou darija algérienne) en signalement de bus à Tizi Ouzou.
Lignes : ${network.lines.map((l) => `${l.id} = ligne ${l.code} (${l.name})`).join("; ")}.
Arrêts : ${network.stops.map((s) => `${s.id} = ${s.name.fr} / ${s.name.ar}`).join("; ")}.
Types : delay (retard), crowded (bus bondé), breakdown (panne), detour (changement d'itinéraire), stop_blocked (arrêt inaccessible).
Utilise uniquement ces identifiants. Mets null si l'information est absente.`,
        prompt: body.text,
        maxOutputTokens: 200,
        abortSignal: AbortSignal.timeout(15000),
      });
      if (parsed) {
        result = {
          lineId: result.lineId ?? (network.lines.some((l) => l.id === parsed.lineId) ? parsed.lineId : null),
          stopId: result.stopId ?? (network.stops.some((s) => s.id === parsed.stopId) ? parsed.stopId : null),
          type: result.type ?? parsed.type,
          delayMinutes: result.delayMinutes ?? parsed.delayMinutes,
        };
      }
    } catch (error) {
      console.error("IA indisponible pour le signalement vocal", error);
    }
  }
  // Si l'arrêt n'appartient qu'à une seule ligne, on en déduit la ligne
  if (!result.lineId && result.stopId) {
    const candidates = network.lines.filter((l) => l.stopIds.includes(result.stopId!));
    if (candidates.length === 1) result.lineId = candidates[0].id;
  }
  if (result.type === "delay" && !result.delayMinutes) result.delayMinutes = 10;
  return ok({ ...result, understood: Boolean(result.lineId && result.type) });
}
