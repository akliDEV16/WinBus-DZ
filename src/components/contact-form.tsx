"use client";

import { Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Alert, Button, Field, Input, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/utils";

export function ContactForm({ defaultName, defaultEmail }: { defaultName?: string; defaultEmail?: string }) {
  const t = useTranslations("contact");
  const te = useTranslations("errors");
  const [form, setForm] = useState({ name: defaultName ?? "", email: defaultEmail ?? "", category: "question", subject: "", body: "", website: "" });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await api("/api/contact", { body: form });
    setLoading(false);
    if (!res.ok) return setError(te(res.error as never));
    setSent(true);
  };

  if (sent) return <Alert tone="success">{t("sent")}</Alert>;
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("name")} htmlFor="cname">
          <Input id="cname" required minLength={2} maxLength={80} autoComplete="name" value={form.name} onChange={set("name")} />
        </Field>
        <Field label={t("email")} htmlFor="cemail">
          <Input id="cemail" type="email" required autoComplete="email" value={form.email} onChange={set("email")} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("category")} htmlFor="ccat">
          <Select id="ccat" value={form.category} onChange={set("category")}>
            {(["question", "bug", "suggestion", "other"] as const).map((c) => (
              <option key={c} value={c}>
                {t(`categories.${c}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("subject")} htmlFor="csubject">
          <Input id="csubject" required minLength={2} maxLength={120} value={form.subject} onChange={set("subject")} />
        </Field>
      </div>
      <Field label={t("message")} htmlFor="cbody">
        <Textarea id="cbody" required minLength={5} maxLength={3000} value={form.body} onChange={set("body")} />
      </Field>
      {/* Champ piège invisible contre les robots */}
      <input type="text" name="website" value={form.website} onChange={set("website")} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden />
      {error && <Alert tone="danger">{error}</Alert>}
      <Button type="submit" loading={loading}>
        <Send className="size-4 rtl:-scale-x-100" aria-hidden />
        {t("send")}
      </Button>
    </form>
  );
}
