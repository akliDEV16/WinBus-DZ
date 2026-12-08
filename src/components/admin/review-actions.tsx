"use client";

import { Check, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui";
import { api } from "@/lib/utils";

export function ReviewActions({ id, status }: { id: number; status: string }) {
  const t = useTranslations("admin");
  const router = useRouter();
  const set = async (s: "approved" | "rejected") => {
    await api(`/api/admin/avis/${id}`, { body: { status: s } });
    router.refresh();
  };
  return (
    <div className="flex gap-2">
      {status !== "approved" && (
        <Button size="sm" variant="success" onClick={() => set("approved")}>
          <Check className="size-4" aria-hidden />
          {t("approve")}
        </Button>
      )}
      {status !== "rejected" && (
        <Button size="sm" variant="outline" onClick={() => set("rejected")}>
          <X className="size-4 text-danger" aria-hidden />
          {t("reject")}
        </Button>
      )}
    </div>
  );
}
