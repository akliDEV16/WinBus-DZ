"use client";

import { Download, KeyRound, Save, SteeringWheel, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import type { PublicUser } from "@/lib/auth";
import { Badge, Button, Card, Field, Input, Select } from "@/components/ui";
import { api } from "@/lib/utils";

export function ProfileForm({ user, stops, lineName }: { user: PublicUser; stops: { id: string; name: string }[]; lineName: string | null }) {
  const t = useTranslations("profile");
  const te = useTranslations("errors");
  const ta = useTranslations("auth");
  const tc = useTranslations("common");
  const router = useRouter();
  const [form, setForm] = useState({ name: user.name, homeStopId: user.homeStopId ?? "", notifyEmail: user.notifyEmail, notifyPush: user.notifyPush, locale: user.locale });
  const [pwd, setPwd] = useState({ current: "", password: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [requested, setRequested] = useState(user.wantsDriver);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const deleteAccount = async () => {
    const res = await api("/api/profil", { method: "DELETE" });
    if (!res.ok) return toast.error(te(res.error as never));
    toast.success(t("deleted"));
    router.push("/");
    router.refresh();
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await api("/api/profil", { method: "PATCH", body: { ...form, homeStopId: form.homeStopId || null } });
    setSaving(false);
    if (!res.ok) return toast.error(te(res.error as never));
    toast.success(tc("saved"));
    router.refresh();
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwd.password !== pwd.confirm) return toast.error(te("password_mismatch"));
    setSavingPwd(true);
    const res = await api("/api/profil/mot-de-passe", { body: pwd });
    setSavingPwd(false);
    if (!res.ok) return toast.error(te(res.error as never));
    toast.success(t("passwordChanged"));
    setPwd({ current: "", password: "", confirm: "" });
  };

  const requestDriver = async () => {
    const res = await api("/api/profil/chauffeur", { body: {} });
    if (!res.ok) return toast.error(te(res.error as never));
    setRequested(true);
    toast.success(t("driverRequested"));
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <form onSubmit={save} className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="primary">{t(`roles.${user.role}`)}</Badge>
            {lineName && <Badge tone="success">{t("assignedLine")} : {lineName}</Badge>}
            <Badge title={t("trustHint")}>
              {t("trust")} : {user.trust.toFixed(2)}
            </Badge>
          </div>
          <Field label={t("name")} htmlFor="name">
            <Input id="name" required minLength={2} maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label={t("email")} htmlFor="email">
            <Input id="email" value={user.email} disabled dir="ltr" />
          </Field>
          <Field label={t("homeStop")} htmlFor="home">
            <Select id="home" value={form.homeStopId} onChange={(e) => setForm({ ...form, homeStopId: e.target.value })}>
              <option value="">{t("none")}</option>
              {stops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("language")} htmlFor="locale">
            <Select id="locale" value={form.locale} onChange={(e) => setForm({ ...form, locale: e.target.value })}>
              <option value="fr">Français</option>
              <option value="en">English</option>
              <option value="ar">العربية</option>
            </Select>
          </Field>
          <label className="flex cursor-pointer items-center gap-3 text-sm">
            <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={form.notifyEmail} onChange={(e) => setForm({ ...form, notifyEmail: e.target.checked })} />
            {t("notifyEmail")}
          </label>
          <label className="flex cursor-pointer items-center gap-3 text-sm">
            <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={form.notifyPush} onChange={(e) => setForm({ ...form, notifyPush: e.target.checked })} />
            {t("notifyPush")}
          </label>
          <Button type="submit" loading={saving}>
            <Save className="size-4" aria-hidden />
            {tc("save")}
          </Button>
        </form>
      </Card>
      <div className="space-y-5">
        <Card>
          <form onSubmit={changePassword} className="space-y-4">
            <h2 className="flex items-center gap-2 font-semibold">
              <KeyRound className="size-4 text-primary" aria-hidden />
              {t("password")}
            </h2>
            <Field label={t("currentPassword")} htmlFor="cur">
              <Input id="cur" type="password" autoComplete="current-password" required value={pwd.current} onChange={(e) => setPwd({ ...pwd, current: e.target.value })} />
            </Field>
            <Field label={t("newPassword")} htmlFor="new" hint={ta("passwordHint")}>
              <Input id="new" type="password" autoComplete="new-password" required minLength={8} value={pwd.password} onChange={(e) => setPwd({ ...pwd, password: e.target.value })} />
            </Field>
            <Field label={ta("confirmPassword")} htmlFor="conf">
              <Input id="conf" type="password" autoComplete="new-password" required minLength={8} value={pwd.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} />
            </Field>
            <Button type="submit" variant="outline" loading={savingPwd}>
              {t("password")}
            </Button>
          </form>
        </Card>
        <Card className="space-y-3">
          <h2 className="font-semibold">{t("privacyTitle")}</h2>
          <p className="text-sm text-muted">{t("privacyText")}</p>
          <div className="flex flex-wrap gap-2">
            <a href="/api/profil/donnees" className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-surface px-3.5 text-sm font-semibold hover:bg-surface-2">
              <Download className="size-4" aria-hidden />
              {t("exportData")}
            </a>
            {user.role !== "admin" &&
              (confirmDelete ? (
                <>
                  <Button type="button" size="sm" variant="danger" onClick={deleteAccount}>
                    <Trash2 className="size-4" aria-hidden />
                    {t("confirmDelete")}
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                    {tc("cancel")}
                  </Button>
                </>
              ) : (
                <Button type="button" size="sm" variant="outline" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="size-4 text-danger" aria-hidden />
                  {t("deleteAccount")}
                </Button>
              ))}
          </div>
        </Card>
        {user.role === "user" && (
          <Card>
            <Button type="button" variant="outline" onClick={requestDriver} disabled={requested}>
              <SteeringWheel className="size-4" aria-hidden />
              {requested ? t("driverRequested") : t("requestDriver")}
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}
