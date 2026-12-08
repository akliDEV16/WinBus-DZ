"use client";

import { Megaphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button, Card, Field, Input, LineBadge, Textarea } from "@/components/ui";
import { api, cn } from "@/lib/utils";

export function AnnouncementForm({ lines }: { lines: { id: string; code: string; color: string; name: string }[] }) {
  const t = useTranslations("admin");
  const te = useTranslations("errors");
  const router = useRouter();
  const [lineIds, setLineIds] = useState<string[]>([]);
  const [everyone, setEveryone] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [email, setEmail] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await api<{ sent: number }>("/api/admin/annonces", { body: { lineIds, everyone, title, body, email } });
    setLoading(false);
    if (!res.ok) return toast.error(te(res.error as never));
    toast.success(t("annSent", { count: res.data.sent }));
    setTitle("");
    setBody("");
    router.refresh();
  };

  return (
    <Card>
      <form onSubmit={submit} className="space-y-4">
        <fieldset disabled={everyone}>
          <legend className="mb-1.5 text-sm font-medium">{t("annLines")}</legend>
          <div className="flex flex-wrap gap-2">
            {lines.map((l) => {
              const on = lineIds.includes(l.id);
              return (
                <button
                  key={l.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setLineIds((ids) => (on ? ids.filter((x) => x !== l.id) : [...ids, l.id]))}
                  className={cn("flex items-center gap-2 rounded-full border px-2 py-1 text-sm", on ? "border-primary bg-primary/10" : "border-border", everyone && "opacity-40")}
                >
                  <LineBadge code={l.code} color={l.color} />
                  <span className="max-w-40 truncate">{l.name}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={everyone} onChange={(e) => setEveryone(e.target.checked)} />
          {t("annEveryone")}
        </label>
        <Field label={t("annTitle")} htmlFor="atitle">
          <Input id="atitle" required minLength={3} maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label={t("annBody")} htmlFor="abody">
          <Textarea id="abody" required minLength={5} maxLength={800} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={email} onChange={(e) => setEmail(e.target.checked)} />
          {t("annEmail")}
        </label>
        <Button type="submit" loading={loading} disabled={!everyone && lineIds.length === 0}>
          <Megaphone className="size-4" aria-hidden />
          {t("annSend")}
        </Button>
      </form>
    </Card>
  );
}
