"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import type { LiveMapProps } from "./live-map";

function MapPlaceholder() {
  const t = useTranslations("map");
  return (
    <div className="grid h-full w-full animate-pulse place-items-center bg-surface-2 text-sm text-muted">
      {t("loadingMap")}
    </div>
  );
}

/** La carte Leaflet ne fonctionne que dans le navigateur : chargement différé */
const LiveMapInner = dynamic(() => import("./live-map"), { ssr: false, loading: () => <MapPlaceholder /> });

export function LiveMap(props: LiveMapProps) {
  return <LiveMapInner {...props} />;
}
