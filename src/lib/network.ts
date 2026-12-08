/**
 * ===============================================================
 *  Moteur du réseau WinBus DZ (utilisable côté serveur et navigateur)
 * ===============================================================
 * - Géométrie des lignes (distances entre arrêts)
 * - Position des bus simulés à partir des horaires (tous les écrans voient les mêmes bus)
 * - Position des bus réels (GPS du téléphone du chauffeur) projetée sur la ligne
 * - Temps d'arrivée estimé (ETA) à chaque arrêt, corrigé par les retards
 * - Recherche d'itinéraire par l'algorithme de Dijkstra (bus + correspondances + marche)
 */
import { DAY, MINUTE, minutesOfDay, startOfDay } from "./time";

export type Locale = "fr" | "en" | "ar";
export type Stop = { id: string; name: Record<Locale, string>; lat: number; lng: number };
export type Line = {
  id: string;
  code: string;
  name: string;
  color: string;
  stopIds: string[];
  headwayMin: number;
  speedKmh: number;
  firstDeparture: number;
  lastDeparture: number;
  active: boolean;
};
export type Network = { stops: Stop[]; lines: Line[] };

/** Retard en cours sur une ligne (signalé par les voyageurs ou prévu par le modèle) */
export type LineDelay = { minutes: number; source: "reported" | "predicted" | "none"; breakdownStopId?: string | null };

export const DWELL_MIN = 0.5; // 30 secondes d'arrêt à chaque station
const ROAD_FACTOR = 1.3; // une route n'est jamais une ligne droite
const WALK_M_PER_MIN = 75; // environ 4,5 km/h
const MAX_WALK_M = 900;

/** Distance à vol d'oiseau en mètres (formule de haversine) */
export function haversine(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function stopName(stop: Stop | undefined, locale: string): string {
  if (!stop) return "";
  return stop.name[(locale as Locale)] ?? stop.name.fr;
}

export type LineGeometry = {
  line: Line;
  stops: Stop[];
  cumDist: number[]; // distance (m) depuis le premier arrêt, sens aller
  offsets: [number[], number[]]; // minutes depuis le départ du terminus pour chaque arrêt, [aller, retour]
  totalMin: number;
  lengthM: number;
};

export function lineGeometry(network: Network, line: Line): LineGeometry {
  const byId = new Map(network.stops.map((s) => [s.id, s]));
  const stops = line.stopIds.map((id) => byId.get(id)).filter((s): s is Stop => Boolean(s));
  const cumDist = [0];
  for (let i = 1; i < stops.length; i++) cumDist.push(cumDist[i - 1] + haversine(stops[i - 1], stops[i]) * ROAD_FACTOR);
  const lengthM = cumDist.at(-1) ?? 0;
  const mPerMin = (line.speedKmh * 1000) / 60;
  const forward = cumDist.map((d, i) => d / mPerMin + i * DWELL_MIN);
  const totalMin = forward.at(-1) ?? 0;
  // Retour : du dernier arrêt vers le premier
  const backward = cumDist.map((d, i) => (lengthM - d) / mPerMin + (stops.length - 1 - i) * DWELL_MIN);
  return { line, stops, cumDist, offsets: [forward, backward], totalMin, lengthM };
}

/** Départs du terminus pour un sens donné (le retour est décalé d'une demi-fréquence) */
export function departures(line: Line, direction: 0 | 1): number[] {
  const list: number[] = [];
  const shift = direction === 1 ? Math.round(line.headwayMin / 2) : 0;
  for (let m = line.firstDeparture + shift; m <= line.lastDeparture; m += line.headwayMin) list.push(m);
  return list;
}

export type BusPosition = {
  id: string;
  lineId: string;
  direction: 0 | 1;
  label: string;
  lat: number;
  lng: number;
  distanceM: number; // distance parcourue dans le sens aller
  nextStopId: string | null;
  status: "on_time" | "late" | "unavailable";
  delayMin: number;
  real: boolean;
  crowded: boolean;
  speedKmh?: number | null;
  updatedAt?: number;
};

function interpolate(geo: LineGeometry, distM: number) {
  const { stops, cumDist } = geo;
  if (stops.length === 0) return { lat: 0, lng: 0 };
  if (distM <= 0) return { lat: stops[0].lat, lng: stops[0].lng };
  for (let i = 1; i < stops.length; i++) {
    if (distM <= cumDist[i]) {
      const f = (distM - cumDist[i - 1]) / (cumDist[i] - cumDist[i - 1] || 1);
      return { lat: stops[i - 1].lat + (stops[i].lat - stops[i - 1].lat) * f, lng: stops[i - 1].lng + (stops[i].lng - stops[i - 1].lng) * f };
    }
  }
  const last = stops[stops.length - 1];
  return { lat: last.lat, lng: last.lng };
}

/** Distance parcourue (sens aller) correspondant à un temps écoulé depuis le départ */
function distanceAt(geo: LineGeometry, direction: 0 | 1, elapsedMin: number): number {
  const offsets = geo.offsets[direction];
  const order = direction === 0 ? geo.stops.map((_, i) => i) : geo.stops.map((_, i) => geo.stops.length - 1 - i);
  for (let k = 1; k < order.length; k++) {
    const prev = order[k - 1];
    const cur = order[k];
    const leave = offsets[prev] + DWELL_MIN; // le bus repart après 30 s d'arrêt
    const arrive = offsets[cur];
    if (elapsedMin < leave) return geo.cumDist[prev];
    if (elapsedMin <= arrive) {
      const f = (elapsedMin - leave) / (arrive - leave || 1);
      return geo.cumDist[prev] + (geo.cumDist[cur] - geo.cumDist[prev]) * f;
    }
  }
  return direction === 0 ? geo.lengthM : 0;
}

function nextStopFor(geo: LineGeometry, direction: 0 | 1, distM: number): string | null {
  if (direction === 0) {
    const i = geo.cumDist.findIndex((d) => d > distM + 1);
    return i === -1 ? null : geo.stops[i].id;
  }
  for (let i = geo.cumDist.length - 1; i >= 0; i--) if (geo.cumDist[i] < distM - 1) return geo.stops[i].id;
  return null;
}

/** Bus simulés en circulation à l'instant `now` */
export function simulatedBuses(network: Network, delays: Record<string, LineDelay>, now: number): BusPosition[] {
  const minute = minutesOfDay(now) + (now % MINUTE) / MINUTE;
  const result: BusPosition[] = [];
  for (const line of network.lines) {
    if (!line.active || line.stopIds.length < 2) continue;
    const geo = lineGeometry(network, line);
    const delay = delays[line.id]?.minutes ?? 0;
    const breakdownStop = delays[line.id]?.breakdownStopId ?? null;
    let breakdownAssigned = false;
    for (const direction of [0, 1] as const) {
      departures(line, direction).forEach((dep, index) => {
        const elapsed = minute - dep - delay;
        if (elapsed < 0 || elapsed > geo.totalMin) return;
        const distanceM = distanceAt(geo, direction, elapsed);
        const pos = interpolate(geo, distanceM);
        let status: BusPosition["status"] = delay >= 3 ? "late" : "on_time";
        // Une panne signalée immobilise le bus le plus proche de l'arrêt indiqué
        if (breakdownStop && !breakdownAssigned) {
          const stop = geo.stops.find((s) => s.id === breakdownStop);
          if (stop && haversine(stop, pos) < 1500) {
            status = "unavailable";
            breakdownAssigned = true;
          }
        }
        result.push({
          id: `${line.id}-${direction}-${dep}`,
          lineId: line.id,
          direction,
          label: `${line.code}·${String(index + 1).padStart(2, "0")}`,
          ...pos,
          distanceM,
          nextStopId: nextStopFor(geo, direction, distanceM),
          status,
          delayMin: Math.round(delay),
          real: false,
          crowded: false,
        });
      });
    }
  }
  return result;
}

/** Projette une position GPS sur le tracé de la ligne : distance parcourue (sens aller) */
export function projectOnLine(geo: LineGeometry, point: { lat: number; lng: number }): { distanceM: number; offLineM: number } {
  let best = { distanceM: 0, offLineM: Infinity };
  for (let i = 1; i < geo.stops.length; i++) {
    const a = geo.stops[i - 1];
    const b = geo.stops[i];
    // Projection plane locale (suffisante à l'échelle d'une ville)
    const kx = Math.cos((a.lat * Math.PI) / 180) * 111320;
    const ky = 110540;
    const ax = 0;
    const ay = 0;
    const bx = (b.lng - a.lng) * kx;
    const by = (b.lat - a.lat) * ky;
    const px = (point.lng - a.lng) * kx;
    const py = (point.lat - a.lat) * ky;
    const len2 = bx * bx + by * by || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * bx + (py - ay) * by) / len2));
    const dx = px - t * bx;
    const dy = py - t * by;
    const off = Math.sqrt(dx * dx + dy * dy);
    if (off < best.offLineM) best = { distanceM: geo.cumDist[i - 1] + t * (geo.cumDist[i] - geo.cumDist[i - 1]), offLineM: off };
  }
  return best;
}

export type LiveBusInput = {
  driverId: number;
  lineId: string;
  direction: number;
  lat: number;
  lng: number;
  speedKmh: number | null;
  crowded: boolean;
  updatedAt: number;
};

/** Bus réels (GPS du chauffeur) au format commun */
export function realBuses(network: Network, live: LiveBusInput[]): BusPosition[] {
  const result: BusPosition[] = [];
  for (const b of live) {
    const line = network.lines.find((l) => l.id === b.lineId);
    if (!line) continue;
    const geo = lineGeometry(network, line);
    const direction = (b.direction === 1 ? 1 : 0) as 0 | 1;
    const { distanceM } = projectOnLine(geo, b);
    result.push({
      id: `gps-${b.driverId}`,
      lineId: line.id,
      direction,
      label: `${line.code}·GPS`,
      lat: b.lat,
      lng: b.lng,
      distanceM,
      nextStopId: nextStopFor(geo, direction, distanceM),
      status: "on_time",
      delayMin: 0,
      real: true,
      crowded: b.crowded,
      speedKmh: b.speedKmh,
      updatedAt: b.updatedAt,
    });
  }
  return result;
}

export type Arrival = {
  lineId: string;
  direction: 0 | 1;
  terminusId: string;
  at: number; // horodatage prévu
  scheduledAt: number;
  delayMin: number;
  delaySource: LineDelay["source"];
  real: boolean;
  busLabel: string | null;
  distanceM: number | null;
  status: BusPosition["status"];
};

/** Prochains passages à un arrêt (toutes lignes, deux sens) */
export function arrivalsAtStop(
  network: Network,
  stopId: string,
  delays: Record<string, LineDelay>,
  buses: BusPosition[],
  now: number,
  limitPerLine = 3,
): Arrival[] {
  const dayStart = startOfDay(now);
  const all: Arrival[] = [];
  for (const line of network.lines) {
    if (!line.active) continue;
    const idx = line.stopIds.indexOf(stopId);
    if (idx === -1) continue;
    const geo = lineGeometry(network, line);
    const delay = delays[line.id] ?? { minutes: 0, source: "none" };
    for (const direction of [0, 1] as const) {
      const isTerminus = direction === 0 ? idx === line.stopIds.length - 1 : idx === 0;
      if (isTerminus) continue;
      const terminusId = direction === 0 ? line.stopIds[line.stopIds.length - 1] : line.stopIds[0];
      const offset = geo.offsets[direction][idx];
      const list: Arrival[] = [];
      for (const dep of departures(line, direction)) {
        const scheduledAt = dayStart + (dep + offset) * MINUTE;
        const at = scheduledAt + delay.minutes * MINUTE;
        if (at < now - 30_000) continue;
        const bus = buses.find((b) => !b.real && b.id === `${line.id}-${direction}-${dep}`);
        if (bus?.status === "unavailable") continue;
        list.push({
          lineId: line.id,
          direction,
          terminusId,
          at,
          scheduledAt,
          delayMin: Math.round(delay.minutes),
          delaySource: delay.source,
          real: false,
          busLabel: bus?.label ?? null,
          distanceM: bus ? Math.max(0, Math.abs(geo.cumDist[idx] - bus.distanceM)) : null,
          status: delay.minutes >= 3 ? "late" : "on_time",
        });
        if (list.length >= limitPerLine) break;
      }
      // Bus réels (GPS) qui n'ont pas encore dépassé l'arrêt
      for (const bus of buses.filter((b) => b.real && b.lineId === line.id && b.direction === direction)) {
        const remaining = direction === 0 ? geo.cumDist[idx] - bus.distanceM : bus.distanceM - geo.cumDist[idx];
        if (remaining < -30) continue;
        const speed = bus.speedKmh && bus.speedKmh > 8 ? bus.speedKmh : line.speedKmh;
        const minutes = Math.max(0, remaining) / ((speed * 1000) / 60);
        list.push({
          lineId: line.id,
          direction,
          terminusId,
          at: now + minutes * MINUTE,
          scheduledAt: now + minutes * MINUTE,
          delayMin: 0,
          delaySource: "none",
          real: true,
          busLabel: bus.label,
          distanceM: Math.max(0, remaining),
          status: "on_time",
        });
      }
      all.push(...list);
    }
  }
  return all.sort((a, b) => a.at - b.at);
}

export function lineInService(line: Line, now: number, extraMin = 0): boolean {
  const m = minutesOfDay(now);
  return line.active && m >= line.firstDeparture && m <= line.lastDeparture + extraMin;
}

/* ------------------------------------------------------------------ */
/*  Recherche d'itinéraire : algorithme de Dijkstra                    */
/* ------------------------------------------------------------------ */

export type Place = { kind: "stop"; stopId: string } | { kind: "point"; lat: number; lng: number };

export type Leg =
  | { type: "walk"; fromStopId: string | null; toStopId: string | null; minutes: number; distanceM: number }
  | { type: "bus"; lineId: string; direction: 0 | 1; fromStopId: string; toStopId: string; stopIds: string[]; minutes: number; waitMin: number };

export type RouteResult = {
  legs: Leg[];
  totalMin: number;
  busMin: number;
  walkMin: number;
  transfers: number;
  nextDepartureAt: number | null;
  arrivalAt: number | null;
};

type State = string; // "stopId|lineId:dir" ou "stopId|" (à pied) ou "__origin" / "__dest"
type Edge = { to: State; cost: number; leg?: { kind: "walk" | "board" | "ride" | "alight"; lineKey?: string; distanceM?: number } };

/** Construit le graphe et cherche le trajet le plus rapide (Dijkstra) */
export function planRoute(network: Network, from: Place, to: Place, delays: Record<string, LineDelay>, now: number): RouteResult | null {
  const graph = new Map<State, Edge[]>();
  const add = (a: State, e: Edge) => {
    if (!graph.has(a)) graph.set(a, []);
    graph.get(a)!.push(e);
  };
  const stopById = new Map(network.stops.map((s) => [s.id, s]));

  for (const line of network.lines) {
    if (!line.active || line.stopIds.length < 2) continue;
    const geo = lineGeometry(network, line);
    const delay = delays[line.id]?.minutes ?? 0;
    for (const direction of [0, 1] as const) {
      const key = `${line.id}:${direction}`;
      const order = direction === 0 ? line.stopIds : [...line.stopIds].reverse();
      const offsets = geo.offsets[direction];
      for (let k = 0; k < order.length; k++) {
        const stopId = order[k];
        const here = `${stopId}|${key}`;
        // Monter : attente moyenne = demi-fréquence + retard éventuel
        if (k < order.length - 1) add(`${stopId}|`, { to: here, cost: line.headwayMin / 2 + delay, leg: { kind: "board", lineKey: key } });
        // Descendre (petite pénalité pour éviter les correspondances inutiles)
        add(here, { to: `${stopId}|`, cost: 1, leg: { kind: "alight", lineKey: key } });
        if (k < order.length - 1) {
          const next = order[k + 1];
          const idxA = line.stopIds.indexOf(stopId);
          const idxB = line.stopIds.indexOf(next);
          add(here, { to: `${next}|${key}`, cost: Math.abs(offsets[idxB] - offsets[idxA]), leg: { kind: "ride", lineKey: key } });
        }
      }
    }
  }
  // Marche à pied entre arrêts proches
  for (const a of network.stops) {
    for (const b of network.stops) {
      if (a.id === b.id) continue;
      const d = haversine(a, b) * ROAD_FACTOR;
      if (d <= MAX_WALK_M) add(`${a.id}|`, { to: `${b.id}|`, cost: d / WALK_M_PER_MIN, leg: { kind: "walk", distanceM: d } });
    }
  }
  // Départ et arrivée
  const linkPlace = (place: Place, role: "__origin" | "__dest") => {
    if (place.kind === "stop") {
      if (!stopById.has(place.stopId)) return false;
      if (role === "__origin") add(role, { to: `${place.stopId}|`, cost: 0 });
      else add(`${place.stopId}|`, { to: role, cost: 0 });
      return true;
    }
    const near = network.stops
      .map((s) => ({ s, d: haversine(s, place) * ROAD_FACTOR }))
      .sort((x, y) => x.d - y.d)
      .filter((x, i) => x.d <= 2500 || i < 2);
    for (const { s, d } of near) {
      const leg = { kind: "walk" as const, distanceM: d };
      if (role === "__origin") add(role, { to: `${s.id}|`, cost: d / WALK_M_PER_MIN, leg });
      else add(`${s.id}|`, { to: role, cost: d / WALK_M_PER_MIN, leg });
    }
    return near.length > 0;
  };
  if (!linkPlace(from, "__origin") || !linkPlace(to, "__dest")) return null;

  // Dijkstra
  const dist = new Map<State, number>([["__origin", 0]]);
  const prev = new Map<State, { from: State; edge: Edge }>();
  const done = new Set<State>();
  const queue: State[] = ["__origin"];
  while (queue.length) {
    queue.sort((a, b) => (dist.get(a) ?? Infinity) - (dist.get(b) ?? Infinity));
    const u = queue.shift()!;
    if (done.has(u)) continue;
    done.add(u);
    if (u === "__dest") break;
    for (const e of graph.get(u) ?? []) {
      const nd = (dist.get(u) ?? Infinity) + e.cost;
      if (nd < (dist.get(e.to) ?? Infinity)) {
        dist.set(e.to, nd);
        prev.set(e.to, { from: u, edge: e });
        queue.push(e.to);
      }
    }
  }
  if (!dist.has("__dest")) return null;

  // Reconstruction du chemin
  const steps: { from: State; to: State; edge: Edge }[] = [];
  let cur: State = "__dest";
  while (cur !== "__origin") {
    const p = prev.get(cur);
    if (!p) return null;
    steps.unshift({ from: p.from, to: cur, edge: p.edge });
    cur = p.from;
  }
  const stopOf = (s: State) => (s.startsWith("__") ? null : s.split("|")[0]);
  const legs: Leg[] = [];
  for (const step of steps) {
    const kind = step.edge.leg?.kind;
    if (kind === "walk") {
      const last = legs.at(-1);
      if (last && last.type === "walk") {
        last.minutes += step.edge.cost;
        last.distanceM += step.edge.leg?.distanceM ?? 0;
        last.toStopId = stopOf(step.to);
      } else {
        legs.push({ type: "walk", fromStopId: stopOf(step.from), toStopId: stopOf(step.to), minutes: step.edge.cost, distanceM: step.edge.leg?.distanceM ?? 0 });
      }
    } else if (kind === "board") {
      const [lineId, dir] = (step.edge.leg?.lineKey ?? ":").split(":");
      const stopId = stopOf(step.from)!;
      legs.push({ type: "bus", lineId, direction: (Number(dir) === 1 ? 1 : 0) as 0 | 1, fromStopId: stopId, toStopId: stopId, stopIds: [stopId], minutes: 0, waitMin: step.edge.cost });
    } else if (kind === "ride") {
      const last = legs.at(-1);
      if (last && last.type === "bus") {
        const next = stopOf(step.to)!;
        last.minutes += step.edge.cost;
        last.toStopId = next;
        last.stopIds.push(next);
      }
    }
  }
  const busLegs = legs.filter((l): l is Extract<Leg, { type: "bus" }> => l.type === "bus");
  const walkMin = legs.filter((l) => l.type === "walk").reduce((s, l) => s + l.minutes, 0);
  const busMin = busLegs.reduce((s, l) => s + l.minutes, 0);

  // Prochain départ réel du premier bus à son arrêt de montée
  let nextDepartureAt: number | null = null;
  let arrivalAt: number | null = null;
  if (busLegs.length) {
    const first = busLegs[0];
    const walkBefore = legs.slice(0, legs.indexOf(first)).reduce((s, l) => s + l.minutes, 0);
    const readyAt = now + walkBefore * MINUTE;
    const next = arrivalsAtStop(network, first.fromStopId, delays, [], readyAt, 1).find((a) => a.lineId === first.lineId && a.direction === first.direction);
    if (next) {
      nextDepartureAt = next.at;
      const rest = legs.slice(legs.indexOf(first)).reduce((s, l) => s + l.minutes + (l.type === "bus" && l !== first ? l.waitMin : 0), 0);
      arrivalAt = next.at + rest * MINUTE;
    }
  }
  const totalMin = steps.reduce((s, st) => s + st.edge.cost, 0);
  return {
    legs: legs.map((l) => ({ ...l, minutes: Math.round(l.minutes * 10) / 10 })),
    totalMin: Math.round(totalMin),
    busMin: Math.round(busMin),
    walkMin: Math.round(walkMin),
    transfers: Math.max(0, busLegs.length - 1),
    nextDepartureAt,
    arrivalAt: arrivalAt ?? (busLegs.length === 0 ? now + totalMin * MINUTE : null),
  };
}

export const SERVICE_DAY = DAY;
