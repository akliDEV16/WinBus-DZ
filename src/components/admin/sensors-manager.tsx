"use client";

import { Cpu, Plus, Radio, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import type { Network } from "@/lib/network";
import { stopName } from "@/lib/network";
import { Alert, Badge, Button, Card, Field, Input, LineBadge, Select } from "@/components/ui";
import { api } from "@/lib/utils";

type SensorView = { id: number; name: string; stopId: string; lastSeenAt: number | null; passages: { id: number; lineId: string; observedDelay: number | null; createdAt: number; busTag: string | null }[] };

export function SensorsManager({ network, sensors, origin }: { network: Network; sensors: SensorView[]; origin: string }) {
  const t = useTranslations("admin");
  const te = useTranslations("errors");
  const locale = useLocale();
  const router = useRouter();
  const [name, setName] = useState("");
  const [stopId, setStopId] = useState(network.stops[0]?.id ?? "");
  const [created, setCreated] = useState<{ token: string; name: string } | null>(null);
  const [sim, setSim] = useState<Record<number, { lineId: string; delay: number }>>({});

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api<{ token: string }>("/api/admin/capteurs", { body: { name, stopId } });
    if (!res.ok) return toast.error(te(res.error as never));
    setCreated({ token: res.data.token, name });
    setName("");
    router.refresh();
  };

  const simulate = async (id: number, lineId: string, delay: number) => {
    const res = await api<{ delayMinutes: number | null }>(`/api/admin/capteurs/${id}/simuler`, { body: { lineId, delayMinutes: delay } });
    if (!res.ok) return toast.error(te(res.error as never));
    toast.success(t("sensorSimulated", { minutes: res.data.delayMinutes ?? 0 }));
    router.refresh();
  };

  const remove = async (id: number) => {
    await api(`/api/admin/capteurs/${id}`, { method: "DELETE" });
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <Card>
        <h2 className="mb-1 flex items-center gap-2 font-semibold">
          <Cpu className="size-4 text-primary" aria-hidden />
          {t("sensorHowTitle")}
        </h2>
        <p className="text-sm text-muted">{t("sensorHowText")}</p>
      </Card>

      {sensors.map((s) => {
        const lines = network.lines.filter((l) => l.stopIds.includes(s.stopId));
        const current = sim[s.id] ?? { lineId: lines[0]?.id ?? "", delay: 8 };
        return (
          <Card key={s.id} className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Radio className="size-4 text-success" aria-hidden />
              <p className="font-semibold">{s.name}</p>
              <Badge tone="primary">{stopName(network.stops.find((x) => x.id === s.stopId), locale)}</Badge>
              <span className="ms-auto text-xs text-muted">{s.lastSeenAt ? t("sensorLastSeen", { date: new Date(s.lastSeenAt).toLocaleTimeString(locale === "ar" ? "ar-DZ-u-nu-latn" : locale, { hour: "2-digit", minute: "2-digit" }) }) : t("sensorNever")}</span>
              <Button size="sm" variant="ghost" onClick={() => remove(s.id)} aria-label={t("remove")}>
                <Trash2 className="size-4 text-danger" aria-hidden />
              </Button>
            </div>
            <form
              className="flex flex-wrap items-end gap-3 rounded-2xl bg-surface-2 p-3"
              onSubmit={(e) => {
                e.preventDefault();
                simulate(s.id, current.lineId, current.delay);
              }}
            >
              <Field label={t("col.line")} htmlFor={`l-${s.id}`}>
                <Select id={`l-${s.id}`} value={current.lineId} onChange={(e) => setSim({ ...sim, [s.id]: { ...current, lineId: e.target.value } })}>
                  {lines.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.code} · {l.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t("sensorDelay", { minutes: current.delay })} htmlFor={`d-${s.id}`}>
                <input id={`d-${s.id}`} type="range" min={0} max={30} value={current.delay} onChange={(e) => setSim({ ...sim, [s.id]: { ...current, delay: Number(e.target.value) } })} className="w-48 accent-[var(--primary)]" />
              </Field>
              <Button type="submit" size="sm" disabled={!current.lineId}>
                <Radio className="size-4" aria-hidden />
                {t("sensorSimulate")}
              </Button>
            </form>
            {s.passages.length > 0 && (
              <ul className="space-y-1 text-sm">
                {s.passages.map((p) => {
                  const l = network.lines.find((x) => x.id === p.lineId);
                  return (
                    <li key={p.id} className="flex items-center gap-2">
                      {l && <LineBadge code={l.code} color={l.color} className="h-6 min-w-6 text-xs" />}
                      <span>{new Date(p.createdAt).toLocaleTimeString(locale === "ar" ? "ar-DZ-u-nu-latn" : locale, { hour: "2-digit", minute: "2-digit" })}</span>
                      <span className={p.observedDelay && p.observedDelay >= 2 ? "font-semibold text-warning" : "text-success"}>{p.observedDelay && p.observedDelay >= 2 ? `+${p.observedDelay} min` : t("sensorOnTime")}</span>
                      {p.busTag && <span className="text-xs text-muted">· {p.busTag}</span>}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        );
      })}

      <Card>
        <form onSubmit={create} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Field label={t("sensorName")} htmlFor="sname">
            <Input id="sname" required minLength={3} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Capteur RFID — CHU" />
          </Field>
          <Field label={t("sensorStop")} htmlFor="sstop">
            <Select id="sstop" value={stopId} onChange={(e) => setStopId(e.target.value)}>
              {network.stops.map((s) => (
                <option key={s.id} value={s.id}>
                  {stopName(s, locale)}
                </option>
              ))}
            </Select>
          </Field>
          <Button type="submit">
            <Plus className="size-4" aria-hidden />
            {t("sensorAdd")}
          </Button>
        </form>
        {created && (
          <Alert tone="warning" className="mt-4 space-y-2">
            <p className="font-semibold">{t("sensorTokenOnce", { name: created.name })}</p>
            <code className="block break-all rounded-lg bg-surface p-2 text-xs" dir="ltr">
              {created.token}
            </code>
            <pre className="overflow-x-auto rounded-lg bg-surface p-2 text-xs" dir="ltr">{`curl -X POST ${origin}/api/capteurs/passage \\
  -H "Authorization: Bearer ${created.token}" \\
  -H "Content-Type: application/json" \\
  -d '{"lineId":"u","tag":"04A1B2C3"}'`}</pre>
          </Alert>
        )}
      </Card>
    </div>
  );
}
