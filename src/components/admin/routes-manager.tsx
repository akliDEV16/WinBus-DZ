"use client";

import { Plus, Power } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import type { Geo, RouteView } from "@/lib/booking";
import { Badge, Button, Card, Field, Input, Select } from "@/components/ui";
import { api, cn } from "@/lib/utils";

function CommunePicker({ geo, label, value, onChange, id }: { geo: Geo; label: string; value: string; onChange: (v: string) => void; id: string }) {
  const [w, setW] = useState(15);
  return (
    <Field label={label} htmlFor={id}>
      <div className="grid grid-cols-2 gap-2">
        <Select
          aria-label="Wilaya"
          value={w}
          onChange={(e) => {
            setW(Number(e.target.value));
            onChange("");
          }}
        >
          {geo.wilayas.map((x) => (
            <option key={x.id} value={x.id}>
              {String(x.id).padStart(2, "0")} · {x.nameFr}
            </option>
          ))}
        </Select>
        <Select id={id} required value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">—</option>
          {geo.communes
            .filter((c) => c.wilayaId === w)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </Select>
      </div>
    </Field>
  );
}

export function RoutesManager({ geo, routes, drivers }: { geo: Geo; routes: RouteView[]; drivers: Record<number, string[]> }) {
  const t = useTranslations("admin");
  const tb = useTranslations("booking");
  const te = useTranslations("errors");
  const router = useRouter();
  const [form, setForm] = useState({ code: "", origin: "", dest: "", price: "300", duration: "60", seats: "45", departures: "07:00, 12:00, 17:00", via: "" });
  const [loading, setLoading] = useState(false);
  const name = (id: number) => geo.communes.find((c) => c.id === id)?.name ?? "";

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await api("/api/admin/trajets", {
      body: {
        code: form.code,
        originCommuneId: Number(form.origin),
        destCommuneId: Number(form.dest),
        priceDa: Number(form.price),
        durationMin: Number(form.duration),
        seats: Number(form.seats),
        departures: form.departures.split(",").map((s) => s.trim()).filter(Boolean),
        via: form.via.split(",").map((s) => s.trim()).filter(Boolean),
      },
    });
    setLoading(false);
    if (!res.ok) return toast.error(te(res.error as never));
    toast.success(t("routeSaved"));
    setForm({ ...form, code: "", origin: "", dest: "", via: "" });
    router.refresh();
  };

  const toggle = async (r: RouteView) => {
    const res = await api(`/api/admin/trajets/${r.id}`, { method: "PATCH", body: { active: !r.active } });
    if (res.ok) router.refresh();
  };

  return (
    <div className="space-y-5">
      <Card>
        <h2 className="mb-3 font-semibold">{t("newRoute")}</h2>
        <form onSubmit={create} className="grid gap-3 md:grid-cols-2">
          <CommunePicker geo={geo} id="ro" label={t("origin")} value={form.origin} onChange={(v) => setForm({ ...form, origin: v })} />
          <CommunePicker geo={geo} id="rd" label={t("destination")} value={form.dest} onChange={(v) => setForm({ ...form, dest: v })} />
          <div className="grid grid-cols-4 gap-3 md:col-span-2">
            <Field label={t("routeCode")} htmlFor="rc">
              <Input id="rc" required minLength={2} maxLength={12} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="TO-BJA" />
            </Field>
            <Field label={t("price")} htmlFor="rp">
              <Input id="rp" type="number" min={10} required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </Field>
            <Field label={t("durationMin")} htmlFor="rdu">
              <Input id="rdu" type="number" min={5} required value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
            </Field>
            <Field label={t("capacity")} htmlFor="rs">
              <Input id="rs" type="number" min={1} max={100} required value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value })} />
            </Field>
          </div>
          <Field label={t("departuresLabel")} htmlFor="rdep">
            <Input id="rdep" required dir="ltr" value={form.departures} onChange={(e) => setForm({ ...form, departures: e.target.value })} />
          </Field>
          <Field label={t("viaLabel")} htmlFor="rv">
            <Input id="rv" value={form.via} onChange={(e) => setForm({ ...form, via: e.target.value })} />
          </Field>
          <Button type="submit" loading={loading} className="md:col-span-2">
            <Plus className="size-4" aria-hidden />
            {t("createRoute")}
          </Button>
        </form>
      </Card>
      <div className="grid gap-3 lg:grid-cols-2">
        {routes.map((r) => (
          <Card key={r.id} className={cn("space-y-2 p-4", !r.active && "opacity-60")}>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="primary">{r.code}</Badge>
              <Badge tone={r.kind === "interwilaya" ? "warning" : "success"}>{r.kind === "interwilaya" ? tb("interwilaya") : tb("local")}</Badge>
              {!r.active && <Badge tone="danger">{t("inactive")}</Badge>}
              <Button size="sm" variant="ghost" className="ms-auto" onClick={() => toggle(r)}>
                <Power className="size-4" aria-hidden />
                {r.active ? t("deactivate") : t("activate")}
              </Button>
            </div>
            <p className="font-semibold">
              {name(r.originCommuneId)} ↔ {name(r.destCommuneId)}
            </p>
            <p className="text-xs text-muted">
              {tb("perSeat", { price: r.priceDa })} · {r.durationMin} min · {r.seats} · <span dir="ltr">{r.departures.join(" · ")}</span>
            </p>
            <p className="text-xs text-muted">
              {t("drivers")} : {drivers[r.id]?.join(", ") || "—"}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
