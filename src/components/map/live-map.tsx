"use client";

import L from "leaflet";
import { Fragment, useEffect, useMemo } from "react";
import { CircleMarker, MapContainer, Marker, Polyline, TileLayer, Tooltip, ZoomControl, useMap, useMapEvents } from "react-leaflet";
import { useTheme } from "next-themes";
import { useLocale, useTranslations } from "next-intl";
import type { BusPosition, Network } from "@/lib/network";
import { stopName } from "@/lib/network";
import type { LiveLineState } from "@/lib/delays";
import { CITY_CENTER } from "@/lib/network-data";

export type MapHighlight = { points: [number, number][]; color: string; dashed?: boolean }[];

export type LiveMapProps = {
  network: Network;
  buses: BusPosition[];
  states?: Record<string, LiveLineState>;
  visibleLines?: string[] | null;
  selectedStopId?: string | null;
  onStopClick?: (stopId: string) => void;
  onBusClick?: (bus: BusPosition) => void;
  onMapClick?: (lat: number, lng: number) => void;
  highlight?: MapHighlight | null;
  userPosition?: { lat: number; lng: number } | null;
  extraMarkers?: { lat: number; lng: number; label: string }[];
  fitKey?: string;
  zoom?: number;
  showBuses?: boolean;
  className?: string;
};

const TILE_URL = process.env.NEXT_PUBLIC_TILE_URL || "";
const TILE_ATTRIBUTION = process.env.NEXT_PUBLIC_TILE_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

const iconCache = new Map<string, L.DivIcon>();

/** Les icônes sont mises en cache : le marqueur garde le même élément et glisse en douceur */
function busIcon(bus: BusPosition, color: string) {
  const key = `${bus.lineId}|${bus.status}|${bus.real}|${bus.label.split("·")[0]}|${color}`;
  const cached = iconCache.get(key);
  if (cached) return cached;
  const icon = createBusIcon(bus, color);
  iconCache.set(key, icon);
  return icon;
}

function createBusIcon(bus: BusPosition, color: string) {
  const late = bus.status === "late";
  const down = bus.status === "unavailable";
  const border = down ? "#64748b" : late ? "#f59e0b" : "#ffffff";
  const bg = down ? "#64748b" : color;
  const label = down ? "!" : bus.label.split("·")[0];
  const size = bus.real ? 34 : 28;
  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div class="bus-marker ${bus.real ? "bus-marker-real" : ""}" style="position:relative;width:${size}px;height:${size}px;background:${bg};border-color:${border};${bus.real ? "" : "opacity:.92"}">
      <svg viewBox="0 0 24 24" width="${size * 0.5}" height="${size * 0.5}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="position:absolute;opacity:.25"><rect x="5" y="3" width="14" height="15" rx="3"/></svg>
      <span style="position:relative">${label}</span></div>`,
  });
}

function FitBounds({ network, fitKey, highlight }: { network: Network; fitKey?: string; highlight?: MapHighlight | null }) {
  const map = useMap();
  useEffect(() => {
    const fit = () => {
      map.invalidateSize();
      const pts = highlight?.length ? highlight.flatMap((h) => h.points) : network.stops.map((s) => [s.lat, s.lng] as [number, number]);
      if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 16 });
    };
    const timer = setTimeout(fit, 120);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, map]);
  return null;
}

function ClickCatcher({ onMapClick }: { onMapClick?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick?.(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

/** Carte du réseau : lignes, arrêts, bus en mouvement */
export default function LiveMap({
  network,
  buses,
  states,
  visibleLines,
  selectedStopId,
  onStopClick,
  onBusClick,
  onMapClick,
  highlight,
  userPosition,
  extraMarkers,
  fitKey,
  zoom = 13,
  showBuses = true,
  className,
}: LiveMapProps) {
  const { resolvedTheme } = useTheme();
  const locale = useLocale();
  const t = useTranslations("map");
  const tStatus = useTranslations("status");
  const dark = resolvedTheme === "dark";
  const lineById = useMemo(() => new Map(network.lines.map((l) => [l.id, l])), [network]);
  const stopById = useMemo(() => new Map(network.stops.map((s) => [s.id, s])), [network]);
  const shown = network.lines.filter((l) => l.active && (!visibleLines || visibleLines.includes(l.id)));
  const alertStops = new Set(Object.values(states ?? {}).filter((s) => s.disruption && s.disruptionStopId).map((s) => s.disruptionStopId!));

  return (
    <MapContainer center={[CITY_CENTER.lat, CITY_CENTER.lng]} zoom={zoom} scrollWheelZoom zoomControl={false} className={className} style={{ height: "100%", width: "100%" }} attributionControl>
      <ZoomControl position="bottomright" />
      {/* Fond de carte libre OpenStreetMap (pas de Google Maps). NEXT_PUBLIC_TILE_URL permet
          d'utiliser un serveur de tuiles hébergé en Algérie (souveraineté des données). */}
      {TILE_URL ? (
        <TileLayer key="custom" attribution={TILE_ATTRIBUTION} url={TILE_URL} maxZoom={19} />
      ) : (
        <TileLayer
          key={dark ? "dark" : "light"}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url={`https://{s}.basemaps.cartocdn.com/${dark ? "dark_all" : "rastertiles/voyager"}/{z}/{x}/{y}{r}.png`}
          subdomains={["a", "b", "c", "d"]}
          maxZoom={19}
        />
      )}
      <FitBounds network={network} fitKey={fitKey} highlight={highlight} />
      <ClickCatcher onMapClick={onMapClick} />

      {shown.map((line) => {
        const pts = line.stopIds.map((id) => stopById.get(id)).filter(Boolean).map((s) => [s!.lat, s!.lng] as [number, number]);
        const faded = Boolean(highlight?.length);
        return (
          <Fragment key={line.id}>
            <Polyline positions={pts} pathOptions={{ color: dark ? "#0b1630" : "#ffffff", weight: 9, opacity: faded ? 0.3 : 0.9 }} />
            <Polyline positions={pts} pathOptions={{ color: line.color, weight: 5, opacity: faded ? 0.25 : 0.9 }}>
              <Tooltip sticky>
                {line.code} · {line.name}
              </Tooltip>
            </Polyline>
          </Fragment>
        );
      })}

      {highlight?.map((h, i) => (
        <Polyline key={`h-${i}`} positions={h.points} pathOptions={{ color: h.color, weight: 7, opacity: 1, dashArray: h.dashed ? "4 10" : undefined, className: h.dashed ? "" : "route-dash" }} />
      ))}

      {network.stops.map((stop) => {
        const served = shown.some((l) => l.stopIds.includes(stop.id));
        if (!served && !highlight?.length) return null;
        const selected = stop.id === selectedStopId;
        const alert = alertStops.has(stop.id);
        return (
          <CircleMarker
            key={stop.id}
            center={[stop.lat, stop.lng]}
            radius={selected ? 10 : 7}
            pathOptions={{ color: alert ? "#dc2626" : selected ? "#f59e0b" : "#1d4ed8", weight: selected ? 4 : 3, fillColor: "#ffffff", fillOpacity: 1 }}
            eventHandlers={{ click: () => onStopClick?.(stop.id) }}
          >
            <Tooltip direction="top" offset={[0, -6]}>
              {stopName(stop, locale)}
            </Tooltip>
          </CircleMarker>
        );
      })}

      {showBuses &&
        buses
          .filter((b) => !visibleLines || visibleLines.includes(b.lineId))
          .map((bus) => {
            const line = lineById.get(bus.lineId);
            if (!line) return null;
            const next = bus.nextStopId ? stopById.get(bus.nextStopId) : undefined;
            return (
              <Marker key={bus.id} position={[bus.lat, bus.lng]} icon={busIcon(bus, line.color)} eventHandlers={{ click: () => onBusClick?.(bus) }} zIndexOffset={bus.real ? 1000 : 500}>
                <Tooltip direction="top" offset={[0, -14]}>
                  <div className="text-xs">
                    <p className="font-bold">
                      {t("bus", { label: bus.label })} · {bus.real ? "GPS" : "SIM"}
                    </p>
                    {next && <p>{t("nextStop", { stop: stopName(next, locale) })}</p>}
                    <p>{tStatus(bus.status)}</p>
                  </div>
                </Tooltip>
              </Marker>
            );
          })}

      {userPosition && (
        <CircleMarker center={[userPosition.lat, userPosition.lng]} radius={8} pathOptions={{ color: "#ffffff", weight: 3, fillColor: "#0ea5e9", fillOpacity: 1 }}>
          <Tooltip>{t("locateMe")}</Tooltip>
        </CircleMarker>
      )}
      {extraMarkers?.map((m, i) => (
        <CircleMarker key={`x-${i}`} center={[m.lat, m.lng]} radius={9} pathOptions={{ color: "#ffffff", weight: 3, fillColor: "#f59e0b", fillOpacity: 1 }}>
          <Tooltip permanent direction="top" offset={[0, -8]}>
            {m.label}
          </Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
