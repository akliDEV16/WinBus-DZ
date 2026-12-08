"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button, Card } from "@/components/ui";
import { api } from "@/lib/utils";

export function DemoReset() {
  const t = useTranslations("admin");
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  return (
    <Card className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="font-semibold">{t("demoTitle")}</p>
        <p className="text-sm text-muted">{t("demoText")}</p>
      </div>
      <Button
        variant="outline"
        loading={loading}
        onClick={async () => {
          setLoading(true);
          const res = await api("/api/admin/demo", { body: {} });
          setLoading(false);
          if (res.ok) {
            toast.success(t("demoDone"));
            router.refresh();
          }
        }}
      >
        <RefreshCw className="size-4" aria-hidden />
        {t("demoButton")}
      </Button>
    </Card>
  );
}
