"use client";

import { BellRing, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Alert, Button } from "@/components/ui";
import { api } from "@/lib/utils";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

/** Activer les notifications push sur ce téléphone + son des notifications */
export function PushToggle({ vapidKey }: { vapidKey: string | null }) {
  const t = useTranslations("notifications");
  const [state, setState] = useState<"idle" | "on" | "unsupported" | "denied" | "unconfigured">("idle");
  const [busy, setBusy] = useState(false);
  const [sound, setSound] = useState(true);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setSound(localStorage.getItem("wb-sound") !== "off");
      if (!vapidKey) return setState("unconfigured");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setState("unsupported");
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) setState("on");
    }, 0);
    return () => clearTimeout(timer);
  }, [vapidKey]);

  const enable = async () => {
    if (!vapidKey) return;
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState("denied");
        return;
      }
      const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidKey) }));
      const res = await api("/api/push/abonnement", { body: sub.toJSON() });
      if (res.ok) {
        setState("on");
        toast.success(t("pushEnabled"));
      } else toast.error(t("pushNotConfigured"));
    } catch {
      setState("unsupported");
    } finally {
      setBusy(false);
    }
  };

  const test = async () => {
    const res = await api("/api/push/test", { body: {} });
    if (res.ok) toast.success(t("testTitle"));
  };

  return (
    <div className="space-y-3">
      {state === "unsupported" && <Alert tone="warning">{t("pushUnsupported")}</Alert>}
      {state === "denied" && <Alert tone="warning">{t("pushDenied")}</Alert>}
      {state === "unconfigured" && <Alert tone="warning">{t("pushNotConfigured")}</Alert>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={enable} loading={busy} disabled={state === "on" || state === "unsupported" || state === "unconfigured"} variant={state === "on" ? "success" : "primary"}>
          <BellRing className="size-4" aria-hidden />
          {state === "on" ? t("pushEnabled") : t("enablePush")}
        </Button>
        <Button type="button" variant="outline" onClick={test}>
          <Send className="size-4" aria-hidden />
          {t("test")}
        </Button>
      </div>
      <label className="flex cursor-pointer items-center gap-3 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-[var(--primary)]"
          checked={sound}
          onChange={(e) => {
            setSound(e.target.checked);
            localStorage.setItem("wb-sound", e.target.checked ? "on" : "off");
          }}
        />
        {t("sound")}
      </label>
    </div>
  );
}
