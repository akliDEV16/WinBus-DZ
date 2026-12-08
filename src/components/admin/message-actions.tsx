"use client";

import { Check, Mail, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button, buttonClasses } from "@/components/ui";
import { api } from "@/lib/utils";

export function MessageActions({ id, read, email, subject }: { id: number; read: boolean; email: string; subject: string }) {
  const t = useTranslations("admin");
  const tc = useTranslations("common");
  const router = useRouter();
  return (
    <div className="flex flex-wrap gap-2">
      <a href={`mailto:${email}?subject=${encodeURIComponent(`Re: ${subject}`)}`} className={buttonClasses("primary", "sm")}>
        <Mail className="size-4" aria-hidden />
        {t("reply")}
      </a>
      {!read && (
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            await api(`/api/admin/messages/${id}`, { body: {} });
            router.refresh();
          }}
        >
          <Check className="size-4" aria-hidden />
          {t("markRead")}
        </Button>
      )}
      <Button
        size="sm"
        variant="ghost"
        onClick={async () => {
          await api(`/api/admin/messages/${id}`, { method: "DELETE" });
          router.refresh();
        }}
        aria-label={tc("delete")}
      >
        <Trash2 className="size-4 text-danger" aria-hidden />
      </Button>
    </div>
  );
}
