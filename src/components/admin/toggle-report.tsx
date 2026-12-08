"use client";

import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui";
import { api } from "@/lib/utils";

export function ToggleReport({ id, hidden }: { id: number; hidden: boolean }) {
  const t = useTranslations("admin");
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  return (
    <Button
      size="sm"
      variant="outline"
      loading={loading}
      onClick={async () => {
        setLoading(true);
        await api(`/api/admin/signalements/${id}`, { body: { hidden: !hidden } });
        setLoading(false);
        router.refresh();
      }}
    >
      {hidden ? <Eye className="size-4" aria-hidden /> : <EyeOff className="size-4" aria-hidden />}
      {hidden ? t("unhide") : t("hide")}
    </Button>
  );
}
