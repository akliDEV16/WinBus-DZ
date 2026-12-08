import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WinBus DZ — Bus en direct à Tizi Ouzou",
    short_name: "WinBus DZ",
    description: "Bus en temps réel, itinéraires, temps d'arrivée et signalements des voyageurs à Tizi Ouzou.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f7ff",
    theme_color: "#1d4ed8",
    lang: "fr",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Carte en direct", url: "/carte" },
      { name: "Itinéraire", url: "/itineraire" },
      { name: "Signaler", url: "/espace/signaler" },
    ],
  };
}
