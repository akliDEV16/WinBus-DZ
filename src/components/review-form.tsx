"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Alert, Button, Field, Textarea } from "@/components/ui";
import { api, cn } from "@/lib/utils";

export function ReviewForm() {
  const t = useTranslations("reviews");
  const te = useTranslations("errors");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (sent) return <Alert tone="success">{t("sent")}</Alert>;
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);
        const res = await api("/api/avis", { body: { rating, comment } });
        setLoading(false);
        if (!res.ok) return setError(te(res.error as never));
        setSent(true);
      }}
    >
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">{t("rating")}</legend>
        <div className="flex gap-1" dir="ltr">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setRating(n)} aria-label={t("stars", { count: n })} aria-pressed={rating === n} className="p-0.5">
              <Star className={cn("size-8 transition", n <= rating ? "fill-amber-400 text-amber-400" : "text-border")} />
            </button>
          ))}
        </div>
      </fieldset>
      <Field label={t("comment")} htmlFor="rcomment">
        <Textarea id="rcomment" required minLength={5} maxLength={600} value={comment} onChange={(e) => setComment(e.target.value)} />
      </Field>
      {error && <Alert tone="danger">{error}</Alert>}
      <Button type="submit" loading={loading}>
        {t("submit")}
      </Button>
    </form>
  );
}
