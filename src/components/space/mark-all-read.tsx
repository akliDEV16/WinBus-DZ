"use client";

import { CheckCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui";

export function MarkAllRead() {
  const t = useTranslations("notifications");
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      loading={loading}
      onClick={async () => {
        setLoading(true);
        await fetch("/api/notifications/lues", { method: "POST" });
        setLoading(false);
        router.refresh();
      }}
    >
      <CheckCheck className="size-4" aria-hidden />
      {t("markAll")}
    </Button>
  );
}
