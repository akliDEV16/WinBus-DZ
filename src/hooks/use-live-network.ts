"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { BusPosition, LineDelay, Network } from "@/lib/network";
import { simulatedBuses } from "@/lib/network";
import type { LiveLineState } from "@/lib/delays";

type LiveResponse = { now: number; buses: BusPosition[]; states: Record<string, LiveLineState> };

/**
 * Données du réseau en direct côté navigateur :
 * - le réseau (arrêts + lignes) est chargé une fois
 * - l'état des lignes et les bus GPS réels sont rafraîchis toutes les 5 secondes
 * - les bus simulés sont recalculés chaque seconde localement → mouvement fluide
 */
export function useLiveNetwork(initialNetwork?: Network | null) {
  const [network, setNetwork] = useState<Network | null>(initialNetwork ?? null);
  const [states, setStates] = useState<Record<string, LiveLineState>>({});
  const [realBuses, setRealBuses] = useState<BusPosition[]>([]);
  const [tick, setTick] = useState(() => Date.now());
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const offset = useRef(0); // écart entre l'horloge du serveur et celle du téléphone

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/live", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as LiveResponse;
      offset.current = data.now - Date.now();
      setStates(data.states);
      setRealBuses(data.buses.filter((b) => b.real));
      setUpdatedAt(Date.now());
    } catch {
      /* hors ligne : on garde le dernier état */
    }
  }, []);

  useEffect(() => {
    if (initialNetwork) return;
    let cancelled = false;
    fetch("/api/network", { cache: "no-store" })
      .then((r) => r.json())
      .then((n: Network) => !cancelled && setNetwork(n))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [initialNetwork]);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const poll = setInterval(refresh, 5000);
    const clock = setInterval(() => setTick(Date.now()), 1000);
    return () => {
      clearTimeout(first);
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [refresh]);

  const delays = useMemo(() => Object.fromEntries(Object.entries(states).map(([id, s]) => [id, s.delay])) as Record<string, LineDelay>, [states]);

  const buses = useMemo(() => {
    if (!network) return [];
    const now = tick + offset.current;
    const sim = simulatedBuses(network, delays, now).map((b) => ({ ...b, crowded: Boolean(states[b.lineId]?.crowded) }));
    return [...sim, ...realBuses];
  }, [network, delays, tick, realBuses, states]);

  return { network, states, delays, buses, now: tick + offset.current, updatedAt, refresh };
}
