"use client";

import { Bell } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Notif = { id: number; title: string; body: string; link: string | null; read: boolean; createdAt: number };

/** Petit « ding » généré par le navigateur (aucun fichier audio nécessaire) */
export function playDing() {
  try {
    if (localStorage.getItem("wb-sound") === "off") return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const notes = [880, 1320];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      const t0 = ctx.currentTime + i * 0.14;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.2, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
      o.connect(g).connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + 0.4);
    });
    setTimeout(() => ctx.close(), 1200);
  } catch {
    /* son indisponible */
  }
}

export function mapLink(link: string | null, adminBase?: string | null) {
  if (!link) return null;
  if (link.startsWith("/console")) return adminBase ? adminBase + link.slice("/console".length) : null;
  return link;
}

export function NotificationBell({ adminBase }: { adminBase?: string | null }) {
  const t = useTranslations("notifications");
  const format = useFormatter();
  const [items, setItems] = useState<Notif[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(0);
  const last = useRef<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { notifications: Notif[]; unread: number };
      setItems(data.notifications);
      setUnread(data.unread);
      setNow(Date.now());
      const newest = data.notifications[0]?.id ?? 0;
      if (last.current !== null && newest > last.current && data.unread > 0) playDing();
      last.current = newest;
    } catch {
      /* hors ligne */
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const timer = setInterval(load, 15000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const markAll = async () => {
    await fetch("/api/notifications/lues", { method: "POST" });
    setItems((list) => list.map((n) => ({ ...n, read: true })));
    setUnread(0);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative grid size-10 place-items-center rounded-full text-fg transition hover:bg-surface-2"
        aria-label={`${t("title")}${unread ? ` (${t("unread", { count: unread })})` : ""}`}
        aria-expanded={open}
      >
        <Bell className={cn("size-5", unread > 0 && "animate-[wiggle_1s_ease-in-out]")} />
        {unread > 0 && (
          <span className="absolute -end-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[11px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="card absolute end-0 top-12 z-50 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden p-0">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="font-semibold">{t("title")}</p>
            {unread > 0 && (
              <button type="button" onClick={markAll} className="text-xs font-semibold text-primary hover:underline">
                {t("markAll")}
              </button>
            )}
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted">{t("empty")}</li>}
            {items.slice(0, 12).map((n) => {
              const href = mapLink(n.link, adminBase);
              const content = (
                <div className={cn("flex gap-3 px-4 py-3 text-start transition hover:bg-surface-2", !n.read && "bg-primary/5")}>
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{n.title}</p>
                    <p className="text-sm text-muted">{n.body}</p>
                    <p className="mt-1 text-xs text-muted">{now ? format.relativeTime(n.createdAt, now) : ""}</p>
                  </div>
                </div>
              );
              return (
                <li key={n.id} className="border-b border-border last:border-0">
                  {href ? (
                    <Link href={href} onClick={() => setOpen(false)}>
                      {content}
                    </Link>
                  ) : (
                    content
                  )}
                </li>
              );
            })}
          </ul>
          <Link href="/espace/notifications" onClick={() => setOpen(false)} className="block border-t border-border px-4 py-2.5 text-center text-sm font-semibold text-primary hover:bg-surface-2">
            {t("title")}
          </Link>
        </div>
      )}
    </div>
  );
}
