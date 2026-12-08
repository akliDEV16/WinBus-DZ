"use client";

import { Radio, Satellite } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { Arrival, Network } from "@/lib/network";
import { stopName } from "@/lib/network";
import { LineBadge } from "@/components/ui";
import { cn } from "@/lib/utils";

/** Liste des prochains passages (avec retards et bus GPS) */
export function ArrivalsList({ arrivals, network, now, compact }: { arrivals: Arrival[]; network: Network; now: number; compact?: boolean }) {
  const t = useTranslations("map");
  const tc = useTranslations("common");
  const ts = useTranslations("status");
  const locale = useLocale();
  if (!arrivals.length) return <p className="py-3 text-sm text-muted">{t("noArrivals")}</p>;
  return (
    <ul className="divide-y divide-border">
      {arrivals.map((a, i) => {
        const line = network.lines.find((l) => l.id === a.lineId);
        const terminus = network.stops.find((s) => s.id === a.terminusId);
        const minutes = Math.max(0, Math.round((a.at - now) / 60000));
        return (
          <li key={`${a.lineId}-${a.direction}-${a.at}-${i}`} className={cn("flex items-center gap-3", compact ? "py-2" : "py-2.5")}>
            {line && <LineBadge code={line.code} color={line.color} />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{t("towards", { stop: stopName(terminus, locale) })}</p>
              <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                {a.real ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-success">
                    <Satellite className="size-3" aria-hidden />
                    {tc("realGps")}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <Radio className="size-3" aria-hidden />
                    {tc("simulated")}
                  </span>
                )}
                {a.delayMin > 0 && (
                  <span className="font-semibold text-warning">
                    {a.delaySource === "reported" ? ts("delayReported", { minutes: a.delayMin }) : ts("delayPredicted", { minutes: a.delayMin })}
                  </span>
                )}
                {a.distanceM !== null && a.distanceM > 0 && <span dir="ltr">{a.distanceM >= 1000 ? `${(a.distanceM / 1000).toFixed(1)} km` : `${Math.round(a.distanceM)} m`}</span>}
              </p>
            </div>
            <span className={cn("shrink-0 text-end text-sm font-bold tabular-nums", minutes <= 1 ? "text-success" : "text-fg")}>{tc("inMinutes", { count: minutes })}</span>
          </li>
        );
      })}
    </ul>
  );
}
