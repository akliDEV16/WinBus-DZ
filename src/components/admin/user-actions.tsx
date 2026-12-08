"use client";

import { Check, Pause, Play, SteeringWheel, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button, Input, Select } from "@/components/ui";
import { api } from "@/lib/utils";

type Action = "accept" | "accept_driver" | "refuse" | "suspend" | "reactivate" | "make_driver" | "make_user" | "assign";

/** Boutons de décision sur un compte (motif obligatoire pour refuser / suspendre) */
export function UserActions({ userId, status, role, wantsDriver, lines }: { userId: number; status: string; role: string; wantsDriver: boolean; lines: { id: number; label: string }[] }) {
  const t = useTranslations("admin");
  const te = useTranslations("errors");
  const router = useRouter();
  const [mode, setMode] = useState<null | "refuse" | "suspend" | "driver">(null);
  const [reason, setReason] = useState("");
  const [lineId, setLineId] = useState(lines[0]?.id ?? 0);
  const [loading, setLoading] = useState(false);

  const run = async (action: Action, extra: { reason?: string; routeId?: number } = {}) => {
    setLoading(true);
    const res = await api(`/api/admin/utilisateurs/${userId}`, { body: { action, ...extra } });
    setLoading(false);
    if (!res.ok) return toast.error(te(res.error as never));
    toast.success(t("done"));
    setMode(null);
    setReason("");
    router.refresh();
  };

  if (mode === "refuse" || mode === "suspend") {
    return (
      <form
        className="flex w-full flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(mode, { reason });
        }}
      >
        <Input required minLength={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("reasonPlaceholder")} aria-label={t("reason")} className="min-w-48 flex-1" />
        <Button type="submit" size="sm" variant="danger" loading={loading}>
          {t("confirm")}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setMode(null)}>
          <X className="size-4" />
        </Button>
      </form>
    );
  }
  if (mode === "driver") {
    return (
      <form
        className="flex w-full flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(status === "pending" ? "accept_driver" : role === "driver" ? "assign" : "make_driver", { routeId: lineId });
        }}
      >
        <Select value={lineId} onChange={(e) => setLineId(Number(e.target.value))} aria-label={t("chooseRoute")} className="min-w-48 flex-1">
          {lines.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </Select>
        <Button type="submit" size="sm" loading={loading}>
          {t("confirm")}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setMode(null)}>
          <X className="size-4" />
        </Button>
      </form>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      {status === "pending" && (
        <>
          <Button size="sm" variant="success" loading={loading} onClick={() => run("accept")}>
            <Check className="size-4" aria-hidden />
            {t("accept")}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setMode("driver")}>
            <SteeringWheel className="size-4" aria-hidden />
            {t("acceptDriver")}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setMode("refuse")}>
            <X className="size-4 text-danger" aria-hidden />
            {t("refuse")}
          </Button>
        </>
      )}
      {status === "active" && (
        <>
          {role === "user" && (
            <Button size="sm" variant={wantsDriver ? "primary" : "outline"} onClick={() => setMode("driver")}>
              <SteeringWheel className="size-4" aria-hidden />
              {t("makeDriver")}
            </Button>
          )}
          {role === "driver" && (
            <>
              <Button size="sm" variant="primary" onClick={() => setMode("driver")}>
                <SteeringWheel className="size-4" aria-hidden />
                {t("assignRoute")}
              </Button>
              <Button size="sm" variant="outline" loading={loading} onClick={() => run("make_user")}>
                {t("makeUser")}
              </Button>
            </>
          )}
          <Button size="sm" variant="outline" onClick={() => setMode("suspend")}>
            <Pause className="size-4 text-danger" aria-hidden />
            {t("suspend")}
          </Button>
        </>
      )}
      {(status === "suspended" || status === "refused") && (
        <Button size="sm" variant="outline" loading={loading} onClick={() => run("reactivate")}>
          <Play className="size-4" aria-hidden />
          {t("reactivate")}
        </Button>
      )}
    </div>
  );
}
