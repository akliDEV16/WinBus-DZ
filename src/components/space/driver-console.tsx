"use client";

import { AlertTriangle, Play, Satellite, Square, Users } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Network } from "@/lib/network";
import { stopName } from "@/lib/network";
import { Alert, Button, Card, Field, LineBadge, Select } from "@/components/ui";
import { api, cn } from "@/lib/utils";

/**
 * Mode chauffeur : le GPS du téléphone est envoyé toutes les 5 secondes.
 * Le bus apparaît en temps réel (marqueur vert « GPS réel ») sur la carte des voyageurs.
 */
export function DriverConsole({ network, assignedLineId }: { network: Network; assignedLineId: string | null }) {
  const t = useTranslations("driver");
  const te = useTranslations("errors");
  const locale = useLocale();
  const format = useFormatter();
  const [lineId, setLineId] = useState(assignedLineId ?? network.lines[0]?.id ?? "");
  const [direction, setDirection] = useState<0 | 1>(0);
  const [live, setLive] = useState(false);
  const [crowded, setCrowded] = useState(false);
  const [lastSent, setLastSent] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [count, setCount] = useState(0);
  const watchId = useRef<number | null>(null);
  const lastPos = useRef<GeolocationPosition | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const settings = useRef({ lineId, direction, crowded });
  const line = network.lines.find((l) => l.id === lineId);

  useEffect(() => {
    settings.current = { lineId, direction, crowded };
  }, [lineId, direction, crowded]);

  const send = async () => {
    const p = lastPos.current;
    if (!p) return;
    const speed = p.coords.speed !== null && p.coords.speed >= 0 ? p.coords.speed * 3.6 : null;
    const res = await api("/api/chauffeur/position", {
      body: { ...settings.current, lat: p.coords.latitude, lng: p.coords.longitude, speedKmh: speed, accuracy: p.coords.accuracy },
    });
    if (res.ok) {
      setLastSent(Date.now());
      setCount((c) => c + 1);
    }
  };

  const start = () => {
    if (!navigator.geolocation) return toast.error(t("geoDenied"));
    watchId.current = navigator.geolocation.watchPosition(
      (p) => {
        const first = !lastPos.current;
        lastPos.current = p;
        setAccuracy(Math.round(p.coords.accuracy));
        if (first) send();
      },
      () => {
        toast.error(t("geoDenied"));
        stop();
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 },
    );
    timer.current = setInterval(send, 5000);
    setLive(true);
  };

  const stop = async () => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    if (timer.current) clearInterval(timer.current);
    watchId.current = null;
    timer.current = null;
    lastPos.current = null;
    setLive(false);
    await api("/api/chauffeur/fin", { body: {} });
  };

  useEffect(
    () => () => {
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
      if (timer.current) clearInterval(timer.current);
    },
    [],
  );

  const breakdown = async () => {
    const p = lastPos.current;
    const res = await api("/api/chauffeur/panne", { body: { lineId, lat: p?.coords.latitude ?? null, lng: p?.coords.longitude ?? null } });
    if (!res.ok) return toast.error(te(res.error as never));
    toast.success(t("breakdownSent"));
  };

  const terminus = (dir: 0 | 1) => (line ? stopName(network.stops.find((s) => s.id === (dir === 0 ? line.stopIds.at(-1) : line.stopIds[0])), locale) : "");

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="space-y-4">
        <Field label={t("line")} htmlFor="line">
          <Select id="line" value={lineId} onChange={(e) => setLineId(e.target.value)} disabled={live || Boolean(assignedLineId)}>
            {network.lines.map((l) => (
              <option key={l.id} value={l.id}>
                {l.code} · {l.name}
              </option>
            ))}
          </Select>
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">{t("direction")}</legend>
          <div className="grid grid-cols-2 gap-2">
            {([0, 1] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDirection(d)}
                aria-pressed={direction === d}
                className={cn("rounded-2xl border p-3 text-sm font-semibold transition", direction === d ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-surface-2")}
              >
                {t("towards", { stop: terminus(d) })}
              </button>
            ))}
          </div>
        </fieldset>
        <button
          type="button"
          onClick={() => setCrowded((v) => !v)}
          aria-pressed={crowded}
          className={cn("flex w-full items-center justify-center gap-2 rounded-2xl border p-3 text-sm font-semibold transition", crowded ? "border-warning bg-warning/10 text-warning" : "border-border hover:bg-surface-2")}
        >
          <Users className="size-4" aria-hidden />
          {crowded ? t("crowded") : t("notCrowded")}
        </button>
        {live ? (
          <Button type="button" variant="danger" size="lg" className="w-full" onClick={stop}>
            <Square className="size-4" aria-hidden />
            {t("stop")}
          </Button>
        ) : (
          <Button type="button" size="lg" className="w-full" onClick={start}>
            <Play className="size-4" aria-hidden />
            {t("start")}
          </Button>
        )}
        <Button type="button" variant="outline" className="w-full" onClick={breakdown}>
          <AlertTriangle className="size-4 text-danger" aria-hidden />
          {t("reportBreakdown")}
        </Button>
      </Card>

      <Card className={cn("flex flex-col items-center justify-center gap-4 text-center", live && "animated-border")}>
        {line && <LineBadge code={line.code} color={line.color} className="h-16 min-w-16 rounded-2xl text-3xl" />}
        <div className={cn("relative grid size-24 place-items-center rounded-full", live ? "bg-success/15 text-success" : "bg-surface-2 text-muted")}>
          {live && <span className="absolute inset-0 animate-ping rounded-full bg-success/20" aria-hidden />}
          <Satellite className="size-10" aria-hidden />
        </div>
        <p className="text-lg font-bold" aria-live="polite">
          {live ? t("live") : t("subtitle")}
        </p>
        {live && (
          <div className="space-y-1 text-sm text-muted">
            {lastSent && <p>{t("lastSent", { time: format.dateTime(lastSent, { hour: "2-digit", minute: "2-digit", second: "2-digit" }) })}</p>}
            {accuracy !== null && <p>{t("accuracy", { meters: accuracy })}</p>}
            <p>{t("sends", { count })}</p>
          </div>
        )}
        <Alert>{t("keepOpen")}</Alert>
      </Card>
    </div>
  );
}
