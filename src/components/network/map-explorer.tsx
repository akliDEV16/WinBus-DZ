"use client";

import { Crosshair, Info, MonitorPlay, Route as RouteIcon, X } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { LiveMap } from "@/components/map/map-loader";
import { useLiveNetwork } from "@/hooks/use-live-network";
import type { Arrival, Network } from "@/lib/network";
import { haversine, stopName } from "@/lib/network";
import { ArrivalsList } from "./arrivals-list";
import { LineStatus } from "./line-status";
import { Badge, LineBadge, buttonClasses } from "@/components/ui";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function MapExplorer({ initialNetwork, initialStopId }: { initialNetwork: Network; initialStopId?: string | null }) {
  const t = useTranslations("map");
  const tc = useTranslations("common");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const { network, buses, states, now } = useLiveNetwork(initialNetwork);
  const net = network ?? initialNetwork;
  const [visible, setVisible] = useState<string[] | null>(null);
  const [stopId, setStopId] = useState<string | null>(initialStopId ?? null);
  const [arrivals, setArrivals] = useState<Arrival[] | null>(null);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);

  const loadArrivals = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/arrets/${id}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { arrivals: Arrival[] };
      setArrivals(data.arrivals);
    } catch {
      /* hors ligne */
    }
  }, []);

  useEffect(() => {
    if (!stopId) return;
    const first = setTimeout(() => loadArrivals(stopId), 0);
    const timer = setInterval(() => loadArrivals(stopId), 10000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [stopId, loadArrivals]);

  const toggleLine = (id: string) => {
    setVisible((cur) => {
      const all = net.lines.map((l) => l.id);
      const base = cur ?? all;
      const next = base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
      return next.length === all.length ? null : next;
    });
  };

  const locate = () => {
    if (!navigator.geolocation) return toast.error(t("locateMe"));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setMe(p);
        const nearest = net.stops.map((s) => ({ s, d: haversine(s, p) })).sort((a, b) => a.d - b.d)[0];
        if (nearest) {
          setStopId(nearest.s.id);
          setArrivals(null);
          const distance = nearest.d >= 1000 ? `${(nearest.d / 1000).toFixed(1)} km` : `${Math.round(nearest.d)} m`;
          toast.success(t("nearestStop", { stop: stopName(nearest.s, locale), distance }));
        }
      },
      () => toast.error(t("locateMe")),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const selectedStop = net.stops.find((s) => s.id === stopId);
  const busCount = buses.filter((b) => !visible || visible.includes(b.lineId)).length;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
      <div className="card relative h-[62vh] min-h-[420px] overflow-hidden p-0 lg:h-[calc(100vh-11rem)]">
        <LiveMap
          network={net}
          buses={buses}
          states={states}
          visibleLines={visible}
          selectedStopId={stopId}
          userPosition={me}
          onStopClick={(id) => {
            setStopId(id);
            setArrivals(null);
          }}
        />
        <div className="pointer-events-none absolute inset-x-3 top-3 z-[500] flex flex-wrap items-start justify-between gap-2">
          <div className="glass pointer-events-auto flex flex-wrap gap-1.5 rounded-2xl border border-border p-1.5" role="group" aria-label={t("filterLines")}>
            {net.lines.map((l) => {
              const on = !visible || visible.includes(l.id);
              return (
                <button key={l.id} type="button" onClick={() => toggleLine(l.id)} aria-pressed={on} className={cn("rounded-xl p-0.5 transition", !on && "opacity-35 grayscale")} title={l.name}>
                  <LineBadge code={l.code} color={l.color} />
                </button>
              );
            })}
          </div>
          <button type="button" onClick={locate} className={buttonClasses("outline", "sm", "glass pointer-events-auto")}>
            <Crosshair className="size-4" aria-hidden />
            <span className="hidden sm:inline">{t("locateMe")}</span>
          </button>
        </div>
        <div className="glass absolute bottom-3 start-3 z-[500] rounded-full border border-border px-3 py-1.5 text-xs font-semibold" aria-live="polite">
          <span className="me-1.5 inline-block size-2 animate-pulse rounded-full bg-success" aria-hidden />
          {t("busesOnMap", { count: busCount })}
        </div>
      </div>

      <aside className="space-y-4">
        <AnimatePresence mode="wait">
          {selectedStop ? (
            <motion.div key={selectedStop.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="card p-4">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t("nextArrivals")}</p>
                  <h2 className="text-lg font-bold">{stopName(selectedStop, locale)}</h2>
                </div>
                <button type="button" onClick={() => setStopId(null)} className="grid size-8 place-items-center rounded-full hover:bg-surface-2" aria-label={tc("close")}>
                  <X className="size-4" />
                </button>
              </div>
              {arrivals ? <ArrivalsList arrivals={arrivals.slice(0, 6)} network={net} now={now} compact /> : <p className="py-3 text-sm text-muted">{tc("loading")}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href={`/arret/${selectedStop.id}`} className={buttonClasses("outline", "sm")}>
                  <MonitorPlay className="size-4" aria-hidden />
                  {t("openBoard")}
                </Link>
                <Link href={`/itineraire?depart=${selectedStop.id}`} className={buttonClasses("primary", "sm")}>
                  <RouteIcon className="size-4" aria-hidden />
                  {t("routeFromHere")}
                </Link>
              </div>
            </motion.div>
          ) : (
            <motion.div key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card flex items-start gap-3 p-4 text-sm text-muted">
              <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              {t("subtitle")}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="card p-4">
          <h2 className="mb-3 font-semibold">{tn("lines")}</h2>
          <ul className="space-y-3">
            {net.lines.map((l) => (
              <li key={l.id} className="flex items-start gap-3">
                <LineBadge code={l.code} color={l.color} />
                <div className="min-w-0 flex-1">
                  <Link href={`/lignes#${l.id}`} className="block truncate text-sm font-medium hover:text-primary">
                    {l.name}
                  </Link>
                  <div className="mt-1">
                    <LineStatus line={l} state={states[l.id]} now={now} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="card space-y-2 p-4 text-xs text-muted">
          <p className="flex items-center gap-2">
            <span className="inline-block size-4 rounded-full border-2 border-white bg-primary shadow" aria-hidden /> {t("legendSimulated")}
          </p>
          <p className="flex items-center gap-2">
            <span className="inline-block size-4 rounded-full border-2 border-success bg-primary shadow" aria-hidden /> {t("legendReal")}
          </p>
          <p className="flex items-center gap-2">
            <span className="inline-block size-4 rounded-full border-2 border-warning bg-primary shadow" aria-hidden /> {t("legendLate")}
          </p>
          <p className="flex items-center gap-2">
            <span className="inline-block size-4 rounded-full border-2 border-white bg-slate-500 shadow" aria-hidden /> {t("legendBreakdown")}
          </p>
          <p className="pt-1">
            <Badge tone="warning">{tc("demoBadge")}</Badge> {t("simulatedNote")}
          </p>
        </div>
      </aside>
    </div>
  );
}
