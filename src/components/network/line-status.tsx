"use client";

import { AlertTriangle, CheckCircle2, Clock, Users, Moon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { LiveLineState } from "@/lib/delays";
import type { Line } from "@/lib/network";
import { lineInService } from "@/lib/network";
import { formatMinutes } from "@/lib/time";
import { Badge } from "@/components/ui";

/** Pastille d'état d'une ligne : normal, retard (signalé ou prévu), perturbée, hors service */
export function LineStatus({ line, state, now }: { line: Line; state?: LiveLineState; now: number }) {
  const t = useTranslations("status");
  const tr = useTranslations("reportTypes");
  if (!lineInService(line, now, 60)) {
    return (
      <Badge tone="neutral">
        <Moon className="size-3.5" aria-hidden />
        {t("serviceEnded", { time: formatMinutes(line.firstDeparture) })}
      </Badge>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {state?.disruption ? (
        <Badge tone="danger">
          <AlertTriangle className="size-3.5" aria-hidden />
          {tr(state.disruption)}
        </Badge>
      ) : null}
      {state && state.delay.minutes > 0 ? (
        <Badge tone="warning">
          <Clock className="size-3.5" aria-hidden />
          {state.delay.source === "reported" ? t("delayReported", { minutes: state.delay.minutes }) : t("delayPredicted", { minutes: state.delay.minutes })}
        </Badge>
      ) : !state?.disruption ? (
        <Badge tone="success">
          <CheckCircle2 className="size-3.5" aria-hidden />
          {t("normal")}
        </Badge>
      ) : null}
      {state?.crowded && (
        <Badge tone="primary">
          <Users className="size-3.5" aria-hidden />
          {t("crowded")}
        </Badge>
      )}
    </span>
  );
}
