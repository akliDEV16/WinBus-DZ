import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Appel JSON vers nos API, avec le code d'erreur renvoyé par le serveur */
export async function api<T = unknown>(url: string, options?: { method?: string; body?: unknown; signal?: AbortSignal }): Promise<{ ok: true; data: T } | { ok: false; error: string; data?: Record<string, unknown> }> {
  try {
    const res = await fetch(url, {
      method: options?.method ?? (options?.body ? "POST" : "GET"),
      headers: options?.body ? { "Content-Type": "application/json" } : undefined,
      body: options?.body ? JSON.stringify(options.body) : undefined,
      signal: options?.signal,
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: (data as { error?: string }).error ?? "server", data: data as Record<string, unknown> };
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, error: "server" };
  }
}
