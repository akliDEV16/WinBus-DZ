"use client";

import { Input } from "@/components/ui";

/** Champ pour le code à 6 chiffres (clavier numérique sur téléphone, remplissage automatique) */
export function CodeInput({ value, onChange, id = "code", label }: { value: string; onChange: (v: string) => void; id?: string; label: string }) {
  return (
    <Input
      id={id}
      aria-label={label}
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="\d{6}"
      maxLength={6}
      required
      dir="ltr"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
      className="text-center font-mono text-2xl tracking-[0.5em]"
      placeholder="••••••"
    />
  );
}
