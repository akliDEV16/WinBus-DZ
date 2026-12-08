"use client";

import { Check, Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { LOCALE_COOKIE, locales } from "@/i18n/config";
import { cn } from "@/lib/utils";

const LABELS: Record<string, string> = { fr: "Français", en: "English", ar: "العربية" };
const SHORT: Record<string, string> = { fr: "FR", en: "EN", ar: "AR" };

function applyLocale(locale: string) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
  fetch("/api/profil", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale }) }).catch(() => {});
}

export function LanguageSwitcher() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={pending}
        className="flex h-10 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold text-fg transition hover:bg-surface-2"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("language")}
      >
        <Languages className="size-4" aria-hidden />
        {SHORT[locale]}
      </button>
      {open && (
        <div role="menu" className="card absolute end-0 top-12 z-50 w-40 overflow-hidden p-1">
          {locales.map((l) => (
            <button
              key={l}
              role="menuitemradio"
              aria-checked={l === locale}
              type="button"
              onClick={() => {
                setOpen(false);
                if (l === locale) return;
                applyLocale(l);
                start(() => router.refresh());
              }}
              className={cn("flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-surface-2", l === locale && "font-semibold text-primary")}
            >
              <span lang={l}>{LABELS[l]}</span>
              {l === locale && <Check className="size-4" aria-hidden />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
