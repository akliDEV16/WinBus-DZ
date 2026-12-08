"use client";

import { BarChart3, Bell, BellOff, Clock, MonitorPlay, Table2 } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import type { LineForecast, LiveLineState } from "@/lib/delays";
import type { Network } from "@/lib/network";
import { lineGeometry, stopName } from "@/lib/network";
import { formatMinutes, minutesOfDay } from "@/lib/time";
import { LineStatus } from "./line-status";
import { Button, LineBadge, buttonClasses } from "@/components/ui";
import { api, cn } from "@/lib/utils";
import { Reveal } from "@/components/motion/reveal";

function ForecastChart({ forecast, color, now }: { forecast: LineForecast; color: string; now: number }) {
  const t = useTranslations("lines");
  const [table, setTable] = useState(false);
  const hourNow = Math.floor(minutesOfDay(now) / 60);
  const data = forecast.hourly.filter((h) => h.hour >= 5 && h.hour <= 22).map((h) => ({ ...h, label: `${h.hour}h` }));
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">{t("forecast")}</p>
        <button type="button" onClick={() => setTable((v) => !v)} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
          {table ? <BarChart3 className="size-3.5" aria-hidden /> : <Table2 className="size-3.5" aria-hidden />}
          {table ? t("chartView") : t("tableView")}
        </button>
      </div>
      {table ? (
        <div className="max-h-56 overflow-y-auto rounded-xl border border-border">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-surface-2">
              <tr>
                <th className="px-2 py-1.5 text-start">{t("hour")}</th>
                <th className="px-2 py-1.5 text-end">{t("expectedDelay")}</th>
                <th className="px-2 py-1.5 text-end">{t("probability")}</th>
              </tr>
            </thead>
            <tbody>
              {data.map((h) => (
                <tr key={h.hour} className={cn("border-t border-border", h.hour === hourNow && "bg-primary/8 font-semibold")}>
                  <td className="px-2 py-1">{h.label}</td>
                  <td className="px-2 py-1 text-end tabular-nums">{h.expectedDelay} min</td>
                  <td className="px-2 py-1 text-end tabular-nums">{Math.round(h.probability * 100)} %</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-44" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 6, right: 4, left: -24, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "var(--muted)" }} tickLine={false} axisLine={false} interval={2} />
              <YAxis tick={{ fontSize: 10, fill: "var(--muted)" }} tickLine={false} axisLine={false} allowDecimals={false} unit="'" />
              <Tooltip
                cursor={{ fill: "var(--surface-2)" }}
                contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12, color: "var(--fg)" }}
                formatter={(v) => [`${v} min`, t("expectedDelay")]}
              />
              <Bar dataKey="expectedDelay" fill={color} radius={[4, 4, 0, 0]} minPointSize={2} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      <p className="mt-2 text-xs text-muted">
        {forecast.peakHours.length ? t("peak", { hours: forecast.peakHours.map((h) => `${h}h`).join(", ") }) : t("noPeak")} · {t("forecastHint")}
      </p>
    </div>
  );
}

export function LinesView({
  network,
  profiles,
  states,
  now,
  followed: initialFollowed,
  loggedIn,
}: {
  network: Network;
  profiles: Record<string, LineForecast>;
  states: Record<string, LiveLineState>;
  now: number;
  followed: string[];
  loggedIn: boolean;
}) {
  const t = useTranslations("lines");
  const te = useTranslations("errors");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const [followed, setFollowed] = useState(initialFollowed);
  const [busy, setBusy] = useState<string | null>(null);

  const toggle = async (lineId: string) => {
    const follow = !followed.includes(lineId);
    setBusy(lineId);
    const res = await api("/api/favoris", { body: { lineId, follow } });
    setBusy(null);
    if (!res.ok) return toast.error(te(res.error as never));
    setFollowed((f) => (follow ? [...f, lineId] : f.filter((x) => x !== lineId)));
    toast.success(follow ? t("following") : t("follow"));
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {network.lines.map((line, i) => {
        const geo = lineGeometry(network, line);
        const isFollowed = followed.includes(line.id);
        return (
          <Reveal key={line.id} delay={i * 0.05}>
            <article id={line.id} className="card scroll-mt-24 overflow-hidden p-0">
              <div className="h-1.5" style={{ background: line.color }} />
              <div className="space-y-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <LineBadge code={line.code} color={line.color} className="h-10 min-w-10 text-lg" />
                    <div>
                      <h2 className="text-lg font-bold">{line.name}</h2>
                      <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3" aria-hidden />
                          {t("every", { minutes: line.headwayMin })}
                        </span>
                        <span>{t("hours", { first: formatMinutes(line.firstDeparture), last: formatMinutes(line.lastDeparture) })}</span>
                        <span>{t("length", { km: (geo.lengthM / 1000).toFixed(1), minutes: Math.round(geo.totalMin) })}</span>
                      </p>
                    </div>
                  </div>
                  {loggedIn ? (
                    <Button size="sm" variant={isFollowed ? "secondary" : "outline"} loading={busy === line.id} onClick={() => toggle(line.id)} title={t("followHint")}>
                      {isFollowed ? <BellOff className="size-4" aria-hidden /> : <Bell className="size-4" aria-hidden />}
                      {isFollowed ? t("following") : t("follow")}
                    </Button>
                  ) : (
                    <Link href="/connexion" className={buttonClasses("outline", "sm")} title={t("loginToFollow")}>
                      <Bell className="size-4" aria-hidden />
                      {t("follow")}
                    </Link>
                  )}
                </div>

                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">{t("liveNow")}</p>
                  <LineStatus line={line} state={states[line.id]} now={now} />
                </div>

                <div>
                  <p className="mb-2 text-sm font-semibold">{t("stops")}</p>
                  <ol className="flex flex-wrap items-center gap-y-2 text-xs">
                    {geo.stops.map((s, k) => (
                      <li key={s.id} className="flex items-center">
                        <Link href={`/arret/${s.id}`} className="rounded-full border border-border bg-surface-2 px-2.5 py-1 font-medium hover:border-primary hover:text-primary" title={tn("stopBoard")}>
                          {stopName(s, locale)}
                        </Link>
                        {k < geo.stops.length - 1 && <span className="mx-1 h-0.5 w-3 rounded" style={{ background: line.color }} aria-hidden />}
                      </li>
                    ))}
                  </ol>
                </div>

                {profiles[line.id] && <ForecastChart forecast={profiles[line.id]} color={line.color} now={now} />}

                <Link href={`/carte`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
                  <MonitorPlay className="size-4" aria-hidden />
                  {tn("map")}
                </Link>
              </div>
            </article>
          </Reveal>
        );
      })}
    </div>
  );
}
