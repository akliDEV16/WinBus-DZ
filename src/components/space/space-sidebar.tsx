"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { SteeringWheel } from "lucide-react";
import { SPACE_LINKS } from "@/components/layout/nav-links";
import { isActive } from "@/components/layout/navbar";
import { cn } from "@/lib/utils";

/** Menu latéral de l'espace (ordinateur) : une page par fonctionnalité */
export function SpaceSidebar({ name, role }: { name: string; role: "user" | "driver" | "admin" }) {
  const t = useTranslations("nav");
  const tp = useTranslations("profile");
  const pathname = usePathname();
  const links = role === "driver" ? [...SPACE_LINKS.slice(0, 1), { href: "/espace/chauffeur", key: "driver" as const, icon: SteeringWheel }, ...SPACE_LINKS.slice(1)] : SPACE_LINKS;
  return (
    <aside className="sticky top-20 hidden h-fit w-60 shrink-0 lg:block">
      <div className="card p-3">
        <div className="mb-3 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-primary to-primary-2 p-3 text-white">
          <span className="grid size-10 place-items-center rounded-full bg-white/20 font-bold">{name.slice(0, 1).toUpperCase()}</span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{name}</p>
            <p className="text-xs text-white/80">{tp(`roles.${role}`)}</p>
          </div>
        </div>
        <nav aria-label={t("spaceMenu")}>
          <ul className="space-y-0.5">
            {links.map((l) => {
              const active = isActive(pathname, l.href);
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className={cn("flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition", active ? "bg-primary/10 text-primary" : "text-fg hover:bg-surface-2")}
                    aria-current={active ? "page" : undefined}
                  >
                    <l.icon className="size-4" aria-hidden />
                    {t(l.key)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </aside>
  );
}
