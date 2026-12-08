import { Bell, Bus, Home, LayoutDashboard, Map, MessageCircle, Mic, Route, Siren, Star, User } from "lucide-react";

/** Pages publiques (barre du haut) */
export const PUBLIC_LINKS = [
  { href: "/", key: "home", icon: Home },
  { href: "/carte", key: "map", icon: Map },
  { href: "/itineraire", key: "route", icon: Route },
  { href: "/lignes", key: "lines", icon: Bus },
  { href: "/contact", key: "contact", icon: MessageCircle },
] as const;

/** Menu de l'espace connecté : une page par fonctionnalité */
export const SPACE_LINKS = [
  { href: "/espace", key: "dashboard", icon: LayoutDashboard },
  { href: "/carte", key: "map", icon: Map },
  { href: "/itineraire", key: "route", icon: Route },
  { href: "/lignes", key: "lines", icon: Bus },
  { href: "/espace/signaler", key: "report", icon: Siren },
  { href: "/espace/mes-lignes", key: "myLines", icon: Star },
  { href: "/espace/assistant", key: "assistant", icon: Mic },
  { href: "/espace/notifications", key: "notifications", icon: Bell },
  { href: "/espace/profil", key: "profile", icon: User },
] as const;

/** Onglets du bas sur téléphone */
export const TAB_LINKS = [
  { href: "/carte", key: "map", icon: Map },
  { href: "/itineraire", key: "route", icon: Route },
  { href: "/espace/signaler", key: "report", icon: Siren },
  { href: "/espace/assistant", key: "assistant", icon: Mic },
  { href: "/espace", key: "dashboard", icon: LayoutDashboard },
] as const;
