import "server-only";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

/**
 * Modèle de langage (n'importe quel fournisseur compatible OpenAI : Groq, OpenRouter, OpenAI…).
 * Variables : AI_BASE_URL, AI_API_KEY, AI_MODEL. Sans clé, WinBus répond sans IA générative
 * (calculs directs : itinéraire, passages, retards) : la démonstration ne tombe jamais en panne.
 */
export function aiConfigured(): boolean {
  return Boolean(process.env.AI_API_KEY && process.env.AI_BASE_URL && process.env.AI_MODEL);
}

export function aiModel() {
  const provider = createOpenAICompatible({
    name: "winbus-ai",
    baseURL: process.env.AI_BASE_URL!,
    apiKey: process.env.AI_API_KEY!,
  });
  return provider.chatModel(process.env.AI_MODEL!);
}
