"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Alert, Button, Field, Input, Select } from "@/components/ui";
import { api } from "@/lib/utils";

export function SignupForm({ stops }: { stops: { id: string; name: string }[] }) {
  const t = useTranslations("auth");
  const te = useTranslations("errors");
  const tp = useTranslations("profile");
  const tc = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", homeStopId: "", wantsDriver: false, consent: false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.password !== form.confirm) return setError(te("password_mismatch"));
    setLoading(true);
    const res = await api<{ email: string; demoCode?: string }>("/api/auth/inscription", { body: { ...form, homeStopId: form.homeStopId || null, locale } });
    setLoading(false);
    if (!res.ok) return setError(te(res.error as never));
    const q = new URLSearchParams({ email: res.data.email });
    if (res.data.demoCode) q.set("demo", res.data.demoCode);
    router.push(`/verification?${q}`);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label={t("name")} htmlFor="name">
        <Input id="name" autoComplete="name" required minLength={2} maxLength={80} value={form.name} onChange={set("name")} />
      </Field>
      <Field label={t("email")} htmlFor="email">
        <Input id="email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} />
      </Field>
      <Field label={t("password")} htmlFor="password" hint={t("passwordHint")}>
        <Input id="password" type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={set("password")} />
      </Field>
      <Field label={t("confirmPassword")} htmlFor="confirm">
        <Input id="confirm" type="password" autoComplete="new-password" required minLength={8} value={form.confirm} onChange={set("confirm")} />
      </Field>
      <Field label={`${t("homeStop")} (${tc("optional")})`} htmlFor="home">
        <Select id="home" value={form.homeStopId} onChange={set("homeStopId")}>
          <option value="">{tp("none")}</option>
          {stops.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      </Field>
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border p-3 text-sm">
        <input type="checkbox" className="mt-0.5 size-4 accent-[var(--primary)]" checked={form.wantsDriver} onChange={set("wantsDriver")} />
        <span>{t("iAmDriver")}</span>
      </label>
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-3 text-sm">
        <input type="checkbox" required className="mt-0.5 size-4 accent-[var(--primary)]" checked={form.consent} onChange={set("consent")} />
        <span>
          {t("consent")}{" "}
          <Link href="/confidentialite" target="_blank" className="font-semibold text-primary underline">
            {t("consentLink")}
          </Link>
        </span>
      </label>
      {error && <Alert tone="danger">{error}</Alert>}
      <Button type="submit" className="w-full" loading={loading} disabled={!form.consent}>
        {t("submitSignup")}
      </Button>
      <p className="text-center text-sm text-muted">
        {t("haveAccount")}{" "}
        <Link href="/connexion" className="font-semibold text-primary hover:underline">
          {t("submitLogin")}
        </Link>
      </p>
    </form>
  );
}
