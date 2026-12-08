"use client";

import { Plus, Save, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import type { Geo } from "@/lib/booking";
import { Badge, Button, Card, Field, Input, Select } from "@/components/ui";
import { api } from "@/lib/utils";

/** Gestion géographique : wilayas, daïras, communes (ajout, correction, suppression) */
export function GeoManager({ geo }: { geo: Geo }) {
  const t = useTranslations("admin");
  const te = useTranslations("errors");
  const router = useRouter();
  const [wilayaId, setWilayaId] = useState(15);
  const w = geo.wilayas.find((x) => x.id === wilayaId);
  const [names, setNames] = useState({ nameFr: w?.nameFr ?? "", nameAr: w?.nameAr ?? "" });
  const [newWilaya, setNewWilaya] = useState({ id: "", nameFr: "", nameAr: "" });
  const [daira, setDaira] = useState("");
  const [commune, setCommune] = useState({ name: "", dairaId: "" });
  const dairas = geo.dairas.filter((d) => d.wilayaId === wilayaId);
  const communes = geo.communes.filter((c) => c.wilayaId === wilayaId);

  const call = async (url: string, method: string, body?: unknown) => {
    const res = await api(url, { method, body });
    if (!res.ok) {
      toast.error(te(res.error as never));
      return false;
    }
    toast.success(method === "DELETE" ? t("deleted") : t("saved"));
    router.refresh();
    return true;
  };

  const select = (id: number) => {
    setWilayaId(id);
    const x = geo.wilayas.find((y) => y.id === id);
    setNames({ nameFr: x?.nameFr ?? "", nameAr: x?.nameAr ?? "" });
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_1.3fr]">
      <div className="space-y-5">
        <Card className="space-y-3">
          <Field label={t("wilaya")} htmlFor="w">
            <Select id="w" value={wilayaId} onChange={(e) => select(Number(e.target.value))}>
              {geo.wilayas.map((x) => (
                <option key={x.id} value={x.id}>
                  {String(x.id).padStart(2, "0")} · {x.nameFr} — {x.nameAr}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("wilayaFr")} htmlFor="wfr">
              <Input id="wfr" value={names.nameFr} onChange={(e) => setNames({ ...names, nameFr: e.target.value })} />
            </Field>
            <Field label={t("wilayaAr")} htmlFor="war">
              <Input id="war" dir="rtl" value={names.nameAr} onChange={(e) => setNames({ ...names, nameAr: e.target.value })} />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => call(`/api/admin/geo/wilayas/${wilayaId}`, "PUT", names)}>
              <Save className="size-4" aria-hidden />
              {t("saveWilaya")}
            </Button>
            <Button size="sm" variant="outline" onClick={() => call(`/api/admin/geo/wilayas/${wilayaId}`, "DELETE")}>
              <Trash2 className="size-4 text-danger" aria-hidden />
              {t("deleteWilaya")}
            </Button>
          </div>
          <p className="text-xs text-muted">
            {t("dairasCount", { count: dairas.length })} · {t("communesCount", { count: communes.length })}
          </p>
        </Card>
        <Card>
          <form
            className="grid grid-cols-[80px_1fr_1fr] gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await call("/api/admin/geo/wilayas", "POST", { id: Number(newWilaya.id), nameFr: newWilaya.nameFr, nameAr: newWilaya.nameAr })) setNewWilaya({ id: "", nameFr: "", nameAr: "" });
            }}
          >
            <Field label={t("wilayaCode")} htmlFor="nwc">
              <Input id="nwc" type="number" min={1} max={200} required value={newWilaya.id} onChange={(e) => setNewWilaya({ ...newWilaya, id: e.target.value })} />
            </Field>
            <Field label={t("wilayaFr")} htmlFor="nwf">
              <Input id="nwf" required minLength={2} value={newWilaya.nameFr} onChange={(e) => setNewWilaya({ ...newWilaya, nameFr: e.target.value })} />
            </Field>
            <Field label={t("wilayaAr")} htmlFor="nwa">
              <Input id="nwa" dir="rtl" required minLength={2} value={newWilaya.nameAr} onChange={(e) => setNewWilaya({ ...newWilaya, nameAr: e.target.value })} />
            </Field>
            <Button type="submit" size="sm" className="col-span-3">
              <Plus className="size-4" aria-hidden />
              {t("addWilaya")}
            </Button>
          </form>
        </Card>
      </div>
      <Card className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <form
            className="flex items-end gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await call("/api/admin/geo/dairas", "POST", { wilayaId, name: daira })) setDaira("");
            }}
          >
            <Field label={t("dairaName")} htmlFor="nd">
              <Input id="nd" required minLength={2} value={daira} onChange={(e) => setDaira(e.target.value)} />
            </Field>
            <Button type="submit" size="icon" aria-label={t("addDaira")}>
              <Plus className="size-4" />
            </Button>
          </form>
          <form
            className="flex items-end gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await call("/api/admin/geo/communes", "POST", { wilayaId, dairaId: commune.dairaId ? Number(commune.dairaId) : null, name: commune.name })) setCommune({ name: "", dairaId: commune.dairaId });
            }}
          >
            <Field label={t("communeName")} htmlFor="nc">
              <Input id="nc" required minLength={2} value={commune.name} onChange={(e) => setCommune({ ...commune, name: e.target.value })} />
            </Field>
            <Select aria-label="Daïra" value={commune.dairaId} onChange={(e) => setCommune({ ...commune, dairaId: e.target.value })} className="w-32">
              <option value="">{t("noDaira")}</option>
              {dairas.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
            <Button type="submit" size="icon" aria-label={t("addCommune")}>
              <Plus className="size-4" />
            </Button>
          </form>
        </div>
        <div className="max-h-[60vh] space-y-3 overflow-y-auto">
          {[...dairas.map((d) => ({ key: String(d.id), title: d.name, list: communes.filter((c) => c.dairaId === d.id) })), { key: "none", title: t("noDaira"), list: communes.filter((c) => !c.dairaId) }]
            .filter((g) => g.list.length || g.key !== "none")
            .map((g) => (
              <div key={g.key} className="rounded-2xl border border-border p-3">
                <p className="mb-2 text-sm font-semibold">
                  {g.title} <Badge>{t("communesCount", { count: g.list.length })}</Badge>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {g.list.map((c) => (
                    <span key={c.id} className="inline-flex items-center gap-1 rounded-full bg-surface-2 py-1 ps-3 pe-1 text-xs">
                      {c.name}
                      <button type="button" onClick={() => call(`/api/admin/geo/communes/${c.id}`, "DELETE")} className="grid size-5 place-items-center rounded-full hover:bg-danger/15" aria-label={`${t("remove")} ${c.name}`}>
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            ))}
        </div>
      </Card>
    </div>
  );
}
