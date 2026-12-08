"use client";

import { AlertTriangle, Ban, Bus, Clock, MapPin, Mic, MicOff, Shuffle, ThumbsDown, ThumbsUp, Users } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { Network } from "@/lib/network";
import { stopName } from "@/lib/network";
import type { RecentReport } from "@/lib/data";
import { SPEECH_LANGS, useSpeechRecognition } from "@/hooks/use-speech";
import { Alert, Badge, Button, Card, Field, LineBadge, Select, Textarea } from "@/components/ui";
import { api, cn } from "@/lib/utils";

const TYPES = [
  { id: "delay", icon: Clock },
  { id: "crowded", icon: Users },
  { id: "breakdown", icon: AlertTriangle },
  { id: "detour", icon: Shuffle },
  { id: "stop_blocked", icon: Ban },
] as const;
type ReportType = (typeof TYPES)[number]["id"];

export function ReportCenter({ network, initialReports, userId, initialNow }: { network: Network; initialReports: RecentReport[]; userId: number; initialNow: number }) {
  const t = useTranslations("report");
  const tr = useTranslations("reportTypes");
  const te = useTranslations("errors");
  const locale = useLocale();
  const format = useFormatter();
  const [lineId, setLineId] = useState(network.lines[0]?.id ?? "");
  const [stopId, setStopId] = useState("");
  const [type, setType] = useState<ReportType>("delay");
  const [delay, setDelay] = useState(10);
  const [note, setNote] = useState("");
  const [checkGeo, setCheckGeo] = useState(true);
  const [loading, setLoading] = useState(false);
  const [reports, setReports] = useState(initialReports);
  const [now, setNow] = useState(initialNow);
  const [voiceText, setVoiceText] = useState<string | null>(null);
  const [source, setSource] = useState<"app" | "voice">("app");
  const line = network.lines.find((l) => l.id === lineId);

  const reload = useCallback(async () => {
    const res = await api<{ reports: RecentReport[] }>("/api/signalements");
    if (res.ok) {
      setReports(res.data.reports);
      setNow(Date.now());
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(reload, 20000);
    return () => clearInterval(timer);
  }, [reload]);

  const onVoice = useCallback(
    async (text: string) => {
      setVoiceText(text);
      const res = await api<{ lineId: string | null; stopId: string | null; type: ReportType | null; delayMinutes: number | null; understood: boolean }>("/api/ia/signalement-vocal", { body: { text } });
      if (!res.ok) return toast.error(te(res.error as never));
      const d = res.data;
      if (d.lineId) setLineId(d.lineId);
      if (d.stopId) setStopId(d.stopId);
      if (d.type) setType(d.type);
      if (d.delayMinutes) setDelay(d.delayMinutes);
      setNote(text);
      setSource("voice");
      if (d.understood) {
        const code = network.lines.find((l) => l.id === d.lineId)?.code ?? "";
        toast.success(t("voiceUnderstood", { type: tr(d.type!), line: code }));
      } else toast.warning(t("voiceNotUnderstood"));
    },
    [network, t, tr, te],
  );
  const speech = useSpeechRecognition(onVoice);

  const position = () =>
    new Promise<{ lat: number; lng: number } | null>((resolve) => {
      if (!checkGeo || !navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 8000 },
      );
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const pos = await position();
    const res = await api<{ geoVerified: boolean }>("/api/signalements", {
      body: { lineId, stopId: stopId || null, type, delayMinutes: type === "delay" ? delay : null, note: note || null, lat: pos?.lat ?? null, lng: pos?.lng ?? null, source },
    });
    setLoading(false);
    if (!res.ok) return toast.error(te(res.error as never));
    toast.success(t("sent"));
    if (pos) toast(res.data.geoVerified ? t("geoOk") : t("geoFar"));
    setNote("");
    setVoiceText(null);
    setSource("app");
    reload();
  };

  const vote = async (id: number, agree: boolean) => {
    const res = await api(`/api/signalements/${id}/vote`, { body: { agree } });
    if (!res.ok) return toast.error(te(res.error as never));
    toast.success(t("voted"));
    reload();
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_400px]">
      <Card className="p-5">
        <div className="mb-5 rounded-2xl border border-primary/25 bg-primary/5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold">{t("voice")}</p>
              <p className="text-xs text-muted">{t("voiceHint")}</p>
            </div>
            <Button
              type="button"
              variant={speech.listening ? "danger" : "primary"}
              onClick={() => (speech.listening ? speech.stop() : speech.start(SPEECH_LANGS[locale] ?? "fr-FR"))}
              disabled={!speech.supported}
              aria-pressed={speech.listening}
            >
              {speech.listening ? <MicOff className="size-4" aria-hidden /> : <Mic className="size-4" aria-hidden />}
              {speech.listening ? t("listening") : t("voice")}
            </Button>
          </div>
          {!speech.supported && <p className="mt-2 text-xs text-muted">{t("voiceUnsupported")}</p>}
          {voiceText && <p className="mt-3 rounded-xl bg-surface p-2 text-sm italic">« {voiceText} »</p>}
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("line")} htmlFor="line">
              <Select
                id="line"
                value={lineId}
                onChange={(e) => {
                  setLineId(e.target.value);
                  setStopId("");
                }}
              >
                {network.lines.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.code} · {l.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("stop")} htmlFor="stop">
              <Select id="stop" value={stopId} onChange={(e) => setStopId(e.target.value)}>
                <option value="">{t("anyStop")}</option>
                {line?.stopIds.map((id) => (
                  <option key={id} value={id}>
                    {stopName(network.stops.find((s) => s.id === id), locale)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">{t("type")}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {TYPES.map((ty) => (
                <button
                  key={ty.id}
                  type="button"
                  onClick={() => setType(ty.id)}
                  aria-pressed={type === ty.id}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-xs font-semibold transition",
                    type === ty.id ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-surface-2",
                  )}
                >
                  <ty.icon className="size-5" aria-hidden />
                  {tr(ty.id)}
                </button>
              ))}
            </div>
          </fieldset>
          {type === "delay" && (
            <Field label={`${t("delayMinutes")} : ${delay} min`} htmlFor="delay">
              <input id="delay" type="range" min={2} max={45} step={1} value={delay} onChange={(e) => setDelay(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
            </Field>
          )}
          <Field label={t("note")} htmlFor="note">
            <Textarea id="note" maxLength={280} placeholder={t("notePlaceholder")} value={note} onChange={(e) => setNote(e.target.value)} className="min-h-20" />
          </Field>
          <label className="flex cursor-pointer items-center gap-3 text-sm">
            <input type="checkbox" checked={checkGeo} onChange={(e) => setCheckGeo(e.target.checked)} className="size-4 accent-[var(--primary)]" />
            <MapPin className="size-4 text-primary" aria-hidden />
            {t("geo")}
          </label>
          <Button type="submit" className="w-full" loading={loading}>
            {t("submit")}
          </Button>
        </form>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 font-semibold">{t("recent")}</h2>
        {reports.length === 0 && <Alert>{t("noRecent")}</Alert>}
        <ul className="space-y-3">
          {reports.slice(0, 12).map((r) => {
            const l = network.lines.find((x) => x.id === r.lineId);
            const s = network.stops.find((x) => x.id === r.stopId);
            const mine = r.userId === userId;
            return (
              <li key={r.id} className="rounded-2xl border border-border p-3">
                <div className="flex items-center gap-2">
                  {l ? <LineBadge code={l.code} color={l.color} /> : <Bus className="size-5" />}
                  <p className="text-sm font-semibold">
                    {tr(r.type)}
                    {r.delayMinutes ? <span className="text-warning"> +{r.delayMinutes} min</span> : null}
                  </p>
                  <span className="ms-auto text-xs text-muted">{format.relativeTime(r.createdAt, now)}</span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {s ? stopName(s, locale) : "—"}
                  {r.author ? ` · ${r.author}` : ""}
                </p>
                {r.note && <p className="mt-1 text-sm">{r.note}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {r.geoVerified && <Badge tone="success">{t("verifiedBadge")}</Badge>}
                  {r.source === "driver" && <Badge tone="primary">{t("driverBadge")}</Badge>}
                  <span className="text-xs text-muted">{t("confirmed", { count: r.agree })}</span>
                  {r.disagree > 0 && <span className="text-xs text-danger">{t("contested", { count: r.disagree })}</span>}
                  {!mine && (
                    <span className="ms-auto flex gap-1">
                      <Button type="button" size="sm" variant="ghost" onClick={() => vote(r.id, true)} title={t("confirm")} aria-label={t("confirm")}>
                        <ThumbsUp className="size-4" aria-hidden />
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => vote(r.id, false)} title={t("contest")} aria-label={t("contest")}>
                        <ThumbsDown className="size-4" aria-hidden />
                      </Button>
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
