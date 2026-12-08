"use client";

import { useEffect } from "react";

/** Enregistre le service worker (application installable + page hors ligne + notifications push) */
export function PwaSetup() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
