"use client";

import { ArrowDownUp, Bus, Clock, Footprints, Info, Navigation, Search } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { LiveMap } from "@/components/map/map-loader";
import type { MapHighlight } from "@/components/map/live-map";
import { useLiveNetwork } from "@/hooks/use-live-network";
import type { Network, Place, RouteResult } from "@/lib/network";
import { stopName } from "@/lib/network";
import { Alert, Button, Field, LineBadge, Select } from "@/components/ui";
import { api } from "@/lib/utils";

const MY_POSITION = "__me";

export function RoutePlanner({ initialNetwork, initialFrom, initialTo }: { initialNetwork: Network; initialFrom?: string | null; initialTo?: string | null }) {
  const t = useTranslations("route");
  const te = useTranslations("errors");
  const format = useFormatter();
  const locale = useLocale();
  const { network, buses, states } = useLiveNetwork(initialNetwork);
  const net = network ?? initialNetwork;
  const [from, setFrom] = useState(initialFrom ?? "");
  const [to, setTo] = useState(initialTo ?? "");
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RouteResult | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const autoRan = useRef(false);

  const sortedStops = useMemo(() => [...net.stops].sort((a, b) => stopName(a, locale).localeCompare(stopName(b, locale), locale)), [net, locale]);

  const getPosition = () =>
    new Promise<{ lat: number; lng: number } | null>((resolve) => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 10000 },
      );
    });

  const search = async (fromId = from, toId = to) => {
    setError(null);
    if (!fromId || !toId) return;
    if (fromId === toId && fromId !== MY_POSITION) return setError(t("same"));
    setLoading(true);
    let origin: Place = { kind: "stop", stopId: fromId };
    let dest: Place = { kind: "stop", stopId: toId };
    if (fromId === MY_POSITION || toId === MY_POSITION) {
      const pos = me ?? (await getPosition());
      if (!pos) {
        setLoading(false);
        return setError(t("geoError"));
      }
      setMe(pos);
      if (fromId === MY_POSITION) origin = { kind: "point", ...pos };
      if (toId === MY_POSITION) dest = { kind: "point", ...pos };
    }
    const res = await api<{ route: RouteResult | null }>("/api/itineraire", { body: { from: origin, to: dest } });
    setLoading(false);
    if (!res.ok) return setError(te(res.error as never));
    setResult(res.data.route);
  };

  useEffect(() => {
    if (autoRan.current || !initialFrom || !initialTo) return;
    const timer = setTimeout(() => {
      autoRan.current = true;
      search(initialFrom, initialTo);
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopById = useMemo(() => new Map(net.stops.map((s) => [s.id, s])), [net]);
  const highlight: MapHighlight | null = useMemo(() => {
    if (!result) return null;
    const segs: MapHighlight = [];
    let cursor: [number, number] | null = from === MY_POSITION && me ? [me.lat, me.lng] : null;
    for (const leg of result.legs) {
      if (leg.type === "bus") {
        const line = net.lines.find((l) => l.id === leg.lineId);
        const pts = leg.stopIds.map((id) => stopById.get(id)).filter(Boolean).map((s) => [s!.lat, s!.lng] as [number, number]);
        if (cursor && pts[0]) segs.push({ points: [cursor, pts[0]], color: "#64748b", dashed: true });
        segs.push({ points: pts, color: line?.color ?? "#1d4ed8" });
        cursor = pts.at(-1) ?? cursor;
      } else {
        const a = leg.fromStopId ? stopById.get(leg.fromStopId) : null;
        const b = leg.toStopId ? stopById.get(leg.toStopId) : null;
        const start: [number, number] | null = a ? [a.lat, a.lng] : cursor;
        const end: [number, number] | null = b ? [b.lat, b.lng] : to === MY_POSITION && me ? [me.lat, me.lng] : null;
        if (start && end) segs.push({ points: [start, end], color: "#64748b", dashed: true });
        cursor = end ?? cursor;
      }
    }
    return segs;
  }, [result, net, stopById, from, to, me]);

  const time = (ts: number) => format.dateTime(ts, { hour: "2-digit", minute: "2-digit" });
  const dist = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`);

  return (
    <div className="grid gap-4 lg:grid-cols-[400px_1fr]">
      <div className="space-y-4">
        <form
          className="card space-y-3 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            search();
          }}
        >
          <Field label={t("from")} htmlFor="from">
            <Select id="from" value={from} onChange={(e) => setFrom(e.target.value)} required>
              <option value="">{t("chooseStop")}</option>
              <option value={MY_POSITION}>📍 {t("myPosition")}</option>
              {sortedStops.map((s) => (
                <option key={s.id} value={s.id}>
                  {stopName(s, locale)}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                setFrom(to);
                setTo(from);
              }}
              className="grid size-9 place-items-center rounded-full border border-border bg-surface hover:bg-surface-2"
              aria-label={t("swap")}
              title={t("swap")}
            >
              <ArrowDownUp className="size-4" />
            </button>
          </div>
          <Field label={t("to")} htmlFor="to">
            <Select id="to" value={to} onChange={(e) => setTo(e.target.value)} required>
              <option value="">{t("chooseStop")}</option>
              <option value={MY_POSITION}>📍 {t("myPosition")}</option>
              {sortedStops.map((s) => (
                <option key={s.id} value={s.id}>
                  {stopName(s, locale)}
                </option>
              ))}
            </Select>
          </Field>
          <Button type="submit" className="w-full" loading={loading}>
            <Search className="size-4" aria-hidden />
            {loading ? t("searching") : t("search")}
          </Button>
          {error && <Alert tone="danger">{error}</Alert>}
        </form>

        {result === null && <Alert tone="warning">{t("noRoute")}</Alert>}
        {result && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-4" aria-live="polite">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-3xl font-bold">{t("total", { minutes: result.totalMin })}</p>
                <p className="text-sm text-muted">{t("transfers", { count: result.transfers })}</p>
              </div>
              <div className="text-end text-sm">
                {result.nextDepartureAt && <p className="font-semibold text-primary">{t("nextBus", { time: time(result.nextDepartureAt) })}</p>}
                {result.arrivalAt && <p className="text-muted">{t("arrivalAt", { time: time(result.arrivalAt) })}</p>}
              </div>
            </div>
            <ol className="relative space-y-4 border-s-2 border-dashed border-border ps-5">
              {result.legs.map((leg, i) => {
                if (leg.type === "walk") {
                  const target = leg.toStopId ? stopById.get(leg.toStopId) : null;
                  return (
                    <li key={i} className="relative">
                      <span className="absolute -start-[1.95rem] grid size-7 place-items-center rounded-full bg-surface-2 text-muted ring-4 ring-surface">
                        <Footprints className="size-4" aria-hidden />
                      </span>
                      <p className="text-sm font-medium">{t("walk", { minutes: Math.max(1, Math.round(leg.minutes)), distance: dist(leg.distanceM) })}</p>
                      {target && <p className="text-xs text-muted">{t("walkTo", { stop: stopName(target, locale) })}</p>}
                    </li>
                  );
                }
                const line = net.lines.find((l) => l.id === leg.lineId);
                const terminus = line ? stopById.get(leg.direction === 0 ? line.stopIds.at(-1)! : line.stopIds[0]) : null;
                return (
                  <li key={i} className="relative">
                    <span className="absolute -start-[1.95rem] grid size-7 place-items-center rounded-full text-white ring-4 ring-surface" style={{ background: line?.color }}>
                      <Bus className="size-4" aria-hidden />
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {line && <LineBadge code={line.code} color={line.color} />}
                      <p className="text-sm font-semibold">{t("takeLine", { code: line?.code ?? "" })}</p>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {stopName(stopById.get(leg.fromStopId), locale)} · {t("direction", { stop: stopName(terminus ?? undefined, locale) })}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                      <Clock className="size-3" aria-hidden />
                      {t("wait", { minutes: Math.round(leg.waitMin) })} · {t("stopsCount", { count: leg.stopIds.length - 1, minutes: Math.round(leg.minutes) })}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-sm font-medium">
                      <Navigation className="size-3.5 text-primary" aria-hidden />
                      {t("getOff", { stop: stopName(stopById.get(leg.toStopId), locale) })}
                    </p>
                  </li>
                );
              })}
            </ol>
          </motion.div>
        )}

        <details className="card p-4 text-sm">
          <summary className="flex cursor-pointer items-center gap-2 font-semibold">
            <Info className="size-4 text-primary" aria-hidden />
            {t("howItWorks")}
          </summary>
          <p className="mt-2 text-muted">{t("howItWorksText")}</p>
        </details>
      </div>

      <div className="card h-[55vh] min-h-[380px] overflow-hidden p-0 lg:h-[calc(100vh-11rem)]">
        <LiveMap
          network={net}
          buses={buses}
          states={states}
          highlight={highlight}
          userPosition={me}
          fitKey={result ? JSON.stringify(result.legs.map((l) => l.type)) + (result.totalMin ?? "") : "all"}
          showBuses={!result}
          onStopClick={(id) => {
            if (!from) setFrom(id);
            else setTo(id);
          }}
        />
      </div>
    </div>
  );
}
