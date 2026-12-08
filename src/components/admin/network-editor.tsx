"use client";

import { ArrowDown, ArrowUp, MapPinPlus, Plus, Printer, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { LiveMap } from "@/components/map/map-loader";
import type { Line, Network } from "@/lib/network";
import { stopName } from "@/lib/network";
import { formatMinutes } from "@/lib/time";
import { Button, Card, Field, Input, LineBadge, Select } from "@/components/ui";
import { api, cn } from "@/lib/utils";

const toMinutes = (v: string) => {
  const [h, m] = v.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

const EMPTY: Line = { id: "nouvelle", code: "", name: "", color: "#0891b2", stopIds: [], headwayMin: 15, speedKmh: 20, firstDeparture: 360, lastDeparture: 1290, active: true };

export function NetworkEditor({ network, qrs }: { network: Network; qrs: { id: string; qr: string }[] }) {
  const t = useTranslations("admin");
  const te = useTranslations("errors");
  const locale = useLocale();
  const router = useRouter();
  const [edit, setEdit] = useState<Line>(network.lines[0] ?? EMPTY);
  const [saving, setSaving] = useState(false);
  const [newStop, setNewStop] = useState<{ lat: number; lng: number } | null>(null);
  const [names, setNames] = useState({ nameFr: "", nameAr: "", nameEn: "" });
  const [addingStop, setAddingStop] = useState(false);
  const [toAdd, setToAdd] = useState("");
  const stopById = useMemo(() => new Map(network.stops.map((s) => [s.id, s])), [network]);

  const move = (i: number, d: -1 | 1) => {
    const ids = [...edit.stopIds];
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    setEdit({ ...edit, stopIds: ids });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { id, ...body } = edit;
    const res = await api<{ id: string }>(`/api/admin/lignes/${id}`, { method: "PUT", body });
    setSaving(false);
    if (!res.ok) return toast.error(te(res.error as never));
    toast.success(t("lineSaved"));
    setEdit({ ...edit, id: res.data.id });
    router.refresh();
  };

  const addStop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStop) return;
    setAddingStop(true);
    const res = await api("/api/admin/arrets", { body: { ...names, ...newStop } });
    setAddingStop(false);
    if (!res.ok) return toast.error(te(res.error as never));
    toast.success(t("stopAdded"));
    setNewStop(null);
    setNames({ nameFr: "", nameAr: "", nameEn: "" });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <Card>
          <div className="mb-4 flex flex-wrap gap-2">
            {network.lines.map((l) => (
              <button key={l.id} type="button" onClick={() => setEdit(l)} className={cn("rounded-xl p-0.5", edit.id === l.id && "ring-2 ring-primary")} title={l.name}>
                <LineBadge code={l.code} color={l.color} />
              </button>
            ))}
            <Button type="button" size="sm" variant="outline" onClick={() => setEdit(EMPTY)}>
              <Plus className="size-4" aria-hidden />
              {t("newLine")}
            </Button>
          </div>
          <form onSubmit={save} className="space-y-3">
            <div className="grid grid-cols-[90px_1fr_70px] gap-3">
              <Field label={t("lineCode")} htmlFor="code">
                <Input id="code" required maxLength={4} value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value })} />
              </Field>
              <Field label={t("lineName")} htmlFor="lname">
                <Input id="lname" required minLength={3} maxLength={80} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
              </Field>
              <Field label={t("lineColor")} htmlFor="color">
                <input id="color" type="color" value={edit.color} onChange={(e) => setEdit({ ...edit, color: e.target.value })} className="h-[42px] w-full cursor-pointer rounded-xl border border-border bg-surface" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field label={t("headway")} htmlFor="hw">
                <Input id="hw" type="number" min={3} max={120} required value={edit.headwayMin} onChange={(e) => setEdit({ ...edit, headwayMin: Number(e.target.value) })} />
              </Field>
              <Field label={t("speed")} htmlFor="sp">
                <Input id="sp" type="number" min={5} max={80} required value={edit.speedKmh} onChange={(e) => setEdit({ ...edit, speedKmh: Number(e.target.value) })} />
              </Field>
              <Field label={t("first")} htmlFor="fd">
                <Input id="fd" type="time" required value={formatMinutes(edit.firstDeparture)} onChange={(e) => setEdit({ ...edit, firstDeparture: toMinutes(e.target.value) })} />
              </Field>
              <Field label={t("last")} htmlFor="ld">
                <Input id="ld" type="time" required value={formatMinutes(edit.lastDeparture)} onChange={(e) => setEdit({ ...edit, lastDeparture: toMinutes(e.target.value) })} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} />
              {t("active")}
            </label>
            <div>
              <p className="mb-1.5 text-sm font-medium">{t("lineStops")}</p>
              <ol className="space-y-1.5">
                {edit.stopIds.map((id, i) => (
                  <li key={id} className="flex items-center gap-2 rounded-xl border border-border px-3 py-1.5 text-sm">
                    <span className="grid size-6 place-items-center rounded-full text-xs font-bold text-white" style={{ background: edit.color }}>
                      {i + 1}
                    </span>
                    <span className="flex-1 truncate">{stopName(stopById.get(id), locale)}</span>
                    <button type="button" onClick={() => move(i, -1)} className="rounded p-1 hover:bg-surface-2" aria-label={t("moveUp")}>
                      <ArrowUp className="size-4" />
                    </button>
                    <button type="button" onClick={() => move(i, 1)} className="rounded p-1 hover:bg-surface-2" aria-label={t("moveDown")}>
                      <ArrowDown className="size-4" />
                    </button>
                    <button type="button" onClick={() => setEdit({ ...edit, stopIds: edit.stopIds.filter((s) => s !== id) })} className="rounded p-1 text-danger hover:bg-surface-2" aria-label={t("remove")}>
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ol>
              <div className="mt-2 flex gap-2">
                <Select value={toAdd} onChange={(e) => setToAdd(e.target.value)} aria-label={t("addStopToLine")}>
                  <option value="">{t("addStopToLine")}</option>
                  {network.stops
                    .filter((s) => !edit.stopIds.includes(s.id))
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {stopName(s, locale)}
                      </option>
                    ))}
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!toAdd}
                  onClick={() => {
                    setEdit({ ...edit, stopIds: [...edit.stopIds, toAdd] });
                    setToAdd("");
                  }}
                >
                  <Plus className="size-4" />
                </Button>
              </div>
            </div>
            <Button type="submit" loading={saving} disabled={edit.stopIds.length < 2}>
              <Save className="size-4" aria-hidden />
              {t("editLine")}
            </Button>
          </form>
        </Card>

        <Card className="flex flex-col gap-3">
          <div>
            <p className="flex items-center gap-2 font-semibold">
              <MapPinPlus className="size-4 text-primary" aria-hidden />
              {t("addStop")}
            </p>
            <p className="text-sm text-muted">{t("addStopHint")}</p>
          </div>
          <div className="h-80 overflow-hidden rounded-2xl border border-border">
            <LiveMap network={network} buses={[]} showBuses={false} onMapClick={(lat, lng) => setNewStop({ lat, lng })} extraMarkers={newStop ? [{ ...newStop, label: names.nameFr || "+" }] : []} />
          </div>
          {newStop && (
            <form onSubmit={addStop} className="grid gap-3 sm:grid-cols-3">
              <Field label={t("stopNameFr")} htmlFor="nfr">
                <Input id="nfr" required minLength={2} maxLength={80} value={names.nameFr} onChange={(e) => setNames({ ...names, nameFr: e.target.value })} />
              </Field>
              <Field label={t("stopNameAr")} htmlFor="nar">
                <Input id="nar" dir="rtl" maxLength={80} value={names.nameAr} onChange={(e) => setNames({ ...names, nameAr: e.target.value })} />
              </Field>
              <Field label={t("stopNameEn")} htmlFor="nen">
                <Input id="nen" maxLength={80} value={names.nameEn} onChange={(e) => setNames({ ...names, nameEn: e.target.value })} />
              </Field>
              <Button type="submit" loading={addingStop} className="sm:col-span-3">
                <Plus className="size-4" aria-hidden />
                {t("addStop")}
              </Button>
            </form>
          )}
        </Card>
      </div>

      <Card>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">{t("qrTitle")}</h2>
            <p className="text-sm text-muted">{t("qrHint")}</p>
          </div>
          <Button type="button" variant="outline" onClick={() => window.print()}>
            <Printer className="size-4" aria-hidden />
            {t("print")}
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {qrs.map((q) => (
            <figure key={q.id} className="rounded-2xl border border-border p-3 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={q.qr} alt="" className="mx-auto w-full max-w-36 rounded-lg bg-white p-1" />
              <figcaption className="mt-2 text-xs font-semibold">{stopName(stopById.get(q.id), locale)}</figcaption>
            </figure>
          ))}
        </div>
      </Card>
    </div>
  );
}
