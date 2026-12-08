"use client";

import { useCallback, useEffect, useState } from "react";
import type { Arrival, Network } from "@/lib/network";
import { ArrivalsList } from "@/components/network/arrivals-list";

/** Prochains passages à l'arrêt habituel, rafraîchis toutes les 15 s */
export function HomeArrivals({ stopId, network, initial, initialNow, lineIds }: { stopId: string; network: Network; initial: Arrival[]; initialNow: number; lineIds?: string[] }) {
  const [arrivals, setArrivals] = useState(initial);
  const [now, setNow] = useState(initialNow);
  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/arrets/${stopId}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { arrivals: Arrival[]; now: number };
      setArrivals(data.arrivals);
      setNow(data.now);
    } catch {
      /* hors ligne */
    }
  }, [stopId]);
  useEffect(() => {
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [load]);
  const list = lineIds?.length ? arrivals.filter((a) => lineIds.includes(a.lineId)) : arrivals;
  return <ArrivalsList arrivals={(list.length ? list : arrivals).slice(0, 5)} network={network} now={now} compact />;
}
