"use client";

import { Expand, Map as MapIcon, Route as RouteIcon } from "lucide-react";
import Link from "next/link";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Arrival, Network, Stop } from "@/lib/network";
import type { RecentPassage } from "@/lib/data";
import { stopName } from "@/lib/network";
import { buttonClasses } from "@/components/ui";

/** Écran d'arrêt façon panneau lumineux, mis à jour toutes les 10 secondes */
export function StopBoard({ stop, network, initial, initialNow, qr, initialPassages }: { stop: Stop; network: Network; initial: Arrival[]; initialNow: number; qr: string; initialPassages: RecentPassage[] }) {
  const t = useTranslations("board");
  const tm = useTranslations("map");
  const tn = useTranslations("nav");
  const tc = useTranslations("common");
  const locale = useLocale();
  const format = useFormatter();
  const [arrivals, setArrivals] = useState(initial);
  const [now, setNow] = useState(initialNow);
  const [passages, setPassages] = useState(initialPassages);
  const boardRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/arrets/${stop.id}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { arrivals: Arrival[]; now: number; passages: RecentPassage[] };
      setArrivals(data.arrivals);
      setNow(data.now);
      setPassages(data.passages ?? []);
    } catch {
      /* hors ligne */
    }
  }, [stop.id]);

  useEffect(() => {
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [load]);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
      <div ref={boardRef} className="overflow-hidden rounded-3xl border-4 border-slate-700 bg-slate-950 p-4 text-white shadow-2xl sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 pb-3">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{t("title")}</p>
            <h2 className="text-xl font-bold sm:text-2xl">{stopName(stop, locale)}</h2>
          </div>
          <p className="led text-3xl font-bold tabular-nums" dir="ltr">
            {format.dateTime(now, { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
        <table className="w-full">
          <thead>
            <tr className="text-xs uppercase tracking-wide text-slate-400">
              <th className="pb-2 text-start font-medium">{t("line")}</th>
              <th className="pb-2 text-start font-medium">{t("destination")}</th>
              <th className="pb-2 text-end font-medium">{t("time")}</th>
            </tr>
          </thead>
          <tbody>
            {arrivals.length === 0 && (
              <tr>
                <td colSpan={3} className="py-6 text-center text-slate-400">
                  {tm("noArrivals")}
                </td>
              </tr>
            )}
            {arrivals.slice(0, 8).map((a, i) => {
              const line = network.lines.find((l) => l.id === a.lineId);
              const terminus = network.stops.find((s) => s.id === a.terminusId);
              const minutes = Math.max(0, Math.round((a.at - now) / 60000));
              return (
                <tr key={`${a.lineId}-${a.at}-${i}`} className="border-t border-slate-800">
                  <td className="py-3 pe-2">
                    <span className="inline-grid h-8 min-w-8 place-items-center rounded-lg px-1.5 font-bold" style={{ background: line?.color }}>
                      {line?.code}
                    </span>
                  </td>
                  <td className="py-3 pe-2">
                    <p className="font-semibold">{stopName(terminus, locale)}</p>
                    <p className="text-xs text-slate-400">
                      {a.real ? `🛰️ ${tc("realGps")}` : tc("simulated")}
                      {a.delayMin > 0 && <span className="text-amber-400"> · +{a.delayMin} min</span>}
                    </p>
                  </td>
                  <td className="led py-3 text-end text-xl font-bold tabular-nums">{minutes <= 1 ? t("approaching") : `${minutes} min`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {passages.length > 0 && (
          <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm">
            <p className="mb-1 font-semibold text-emerald-300">📡 {t("sensorTitle")}</p>
            <ul className="space-y-0.5 text-slate-300">
              {passages.map((p) => {
                const line = network.lines.find((l) => l.id === p.lineId);
                return (
                  <li key={p.id}>
                    {t("sensorPassage", {
                      line: line?.code ?? "",
                      time: format.dateTime(p.createdAt, { hour: "2-digit", minute: "2-digit" }),
                      delay: p.observedDelay && p.observedDelay >= 2 ? `+${p.observedDelay} min` : t("sensorOnTime"),
                    })}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        <p className="mt-4 text-xs text-slate-500">{t("updated")}</p>
      </div>
      <aside className="card space-y-4 p-5 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={`QR — ${stopName(stop, locale)}`} className="mx-auto w-48 rounded-xl bg-white p-2" />
        <p className="text-sm text-muted">{t("qrHint")}</p>
        <div className="flex flex-col gap-2">
          <button type="button" onClick={() => boardRef.current?.requestFullscreen?.()} className={buttonClasses("outline", "sm")}>
            <Expand className="size-4" aria-hidden />
            {t("fullscreen")}
          </button>
          <Link href={`/carte?arret=${stop.id}`} className={buttonClasses("outline", "sm")}>
            <MapIcon className="size-4" aria-hidden />
            {tn("map")}
          </Link>
          <Link href={`/itineraire?depart=${stop.id}`} className={buttonClasses("primary", "sm")}>
            <RouteIcon className="size-4" aria-hidden />
            {tm("routeFromHere")}
          </Link>
        </div>
      </aside>
    </div>
  );
}
