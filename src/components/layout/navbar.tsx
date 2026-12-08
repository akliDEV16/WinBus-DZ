"use client";

import { LogOut, Menu, SteeringWheel, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { LanguageSwitcher } from "./language-switcher";
import { NotificationBell } from "./notification-bell";
import { PUBLIC_LINKS, SPACE_LINKS } from "./nav-links";
import { buttonClasses } from "@/components/ui";
import { cn } from "@/lib/utils";

export type NavUser = { name: string; role: "user" | "driver" | "admin" } | null;

export function isActive(pathname: string, href: string) {
  if (href === "/" || href === "/espace") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar({ user, adminBase }: { user: NavUser; adminBase: string | null }) {
  const t = useTranslations("nav");
  const tc = useTranslations("common");
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const logout = async () => {
    await fetch("/api/auth/deconnexion", { method: "POST" });
    setOpen(false);
    router.push("/");
    router.refresh();
  };

  const links = user ? [{ href: "/espace", key: "dashboard" as const }, ...PUBLIC_LINKS.slice(1)] : PUBLIC_LINKS;

  return (
    <header className={cn("sticky top-0 z-40 transition-all", scrolled ? "glass border-b border-border shadow-sm" : "bg-transparent")}>
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:start-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-white">
        {tc("skipToContent")}
      </a>
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6" aria-label={t("mainMenu")}>
        <Link href="/" className="shrink-0" aria-label="WinBus DZ">
          <Logo />
        </Link>
        <ul className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className={cn(
                  "rounded-full px-3.5 py-2 text-sm font-medium transition hover:bg-surface-2",
                  isActive(pathname, l.href) ? "bg-primary/10 text-primary" : "text-fg",
                )}
                aria-current={isActive(pathname, l.href) ? "page" : undefined}
              >
                {t(l.key)}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-0.5 sm:gap-1">
          <LanguageSwitcher />
          <ThemeToggle />
          {user && <NotificationBell adminBase={adminBase} />}
          {user ? (
            <button type="button" onClick={logout} className="hidden h-10 items-center gap-2 rounded-full px-3 text-sm font-medium text-fg hover:bg-surface-2 lg:flex" title={t("logout")}>
              <LogOut className="size-4" aria-hidden />
              <span className="max-w-28 truncate">{user.name.split(" ")[0]}</span>
            </button>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/connexion" className={buttonClasses("ghost", "sm")}>
                {t("login")}
              </Link>
              <Link href="/inscription" className={buttonClasses("primary", "sm")}>
                {t("signupShort")}
              </Link>
            </div>
          )}
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full hover:bg-surface-2 lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={t("menu")}
            aria-expanded={open}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="glass border-b border-border lg:hidden"
          >
            <ul className="mx-auto grid max-w-7xl gap-1 px-3 py-3 sm:grid-cols-2 sm:px-6">
              {(user ? SPACE_LINKS : PUBLIC_LINKS).map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className={cn("flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium hover:bg-surface-2", isActive(pathname, l.href) && "bg-primary/10 text-primary")}
                  >
                    <l.icon className="size-4" aria-hidden />
                    {t(l.key)}
                  </Link>
                </li>
              ))}
              {user?.role === "driver" && (
                <li>
                  <Link href="/espace/chauffeur" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium hover:bg-surface-2">
                    <SteeringWheel className="size-4" aria-hidden />
                    {t("driver")}
                  </Link>
                </li>
              )}
              {user ? (
                <li>
                  <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium text-danger hover:bg-surface-2">
                    <LogOut className="size-4" aria-hidden />
                    {t("logout")}
                  </button>
                </li>
              ) : (
                <li className="flex gap-2 pt-2 sm:col-span-2">
                  <Link href="/connexion" onClick={() => setOpen(false)} className={buttonClasses("outline", "md", "flex-1")}>
                    {t("login")}
                  </Link>
                  <Link href="/inscription" onClick={() => setOpen(false)} className={buttonClasses("primary", "md", "flex-1")}>
                    {t("signup")}
                  </Link>
                </li>
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
