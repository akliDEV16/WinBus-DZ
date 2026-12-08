"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { DRIVER_TABS, TAB_LINKS } from "./nav-links";
import { isActive } from "./navbar";
import { cn } from "@/lib/utils";

/** Onglets en bas de l'écran sur téléphone (utilisateur connecté) */
export function BottomTabs({ role }: { role: "user" | "driver" | "admin" }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  if (pathname.startsWith("/console")) return null;
  return (
    <nav className="glass fixed inset-x-0 bottom-0 z-40 border-t border-border pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label={t("spaceMenu")}>
      <ul className={cn("mx-auto grid max-w-lg", role === "driver" ? "grid-cols-4" : "grid-cols-5")}>
        {(role === "driver" ? DRIVER_TABS : TAB_LINKS).map((l) => {
          const active = isActive(pathname, l.href);
          return (
            <li key={l.href}>
              <Link href={l.href} className={cn("flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition", active ? "text-primary" : "text-muted")} aria-current={active ? "page" : undefined}>
                <span className={cn("grid h-7 w-12 place-items-center rounded-full transition", active && "bg-primary/12")}>
                  <l.icon className="size-5" aria-hidden />
                </span>
                <span className="max-w-full truncate px-1">{t(l.key)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
