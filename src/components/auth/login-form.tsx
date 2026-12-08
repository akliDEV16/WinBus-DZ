"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Bus, SteeringWheel } from "lucide-react";
import { Alert, Button, Field, Input } from "@/components/ui";
import { api } from "@/lib/utils";

export function LoginForm({ demo }: { demo: { passenger: string; driver: string; password: string } | null }) {
  const t = useTranslations("auth");
  const te = useTranslations("errors");
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e?: React.FormEvent, creds?: { email: string; password: string }) => {
    e?.preventDefault();
    setError(null);
    setLoading(true);
    const body = creds ?? { email, password };
    const res = await api<{ next: string; email?: string; demoCode?: string }>("/api/auth/connexion", { body });
    setLoading(false);
    if (!res.ok) {
      const reason = (res.data?.reason as string) || "";
      return setError(res.error === "refused" ? t("refusedText", { reason: reason || "—" }) : res.error === "suspended" ? t("suspendedText") : te(res.error as never));
    }
    const { next } = res.data;
    if (next === "verify") {
      const q = new URLSearchParams({ email: res.data.email ?? body.email });
      if (res.data.demoCode) q.set("demo", res.data.demoCode);
      return router.push(`/verification?${q}`);
    }
    if (next === "pending") return router.push("/attente");
    const target = params.get("next");
    router.push(target && target.startsWith("/") && !target.startsWith("//") ? target : next === "driver" ? "/espace/chauffeur" : "/espace");
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label={t("email")} htmlFor="email">
        <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label={t("password")} htmlFor="password">
        <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <div className="text-end">
        <Link href="/mot-de-passe-oublie" className="text-sm font-medium text-primary hover:underline">
          {t("forgot")}
        </Link>
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      <Button type="submit" className="w-full" loading={loading}>
        {t("submitLogin")}
      </Button>
      <p className="text-center text-sm text-muted">
        {t("noAccount")}{" "}
        <Link href="/inscription" className="font-semibold text-primary hover:underline">
          {t("submitSignup")}
        </Link>
      </p>
      {demo && (
        <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-3">
          <p className="mb-2 text-center text-xs font-semibold text-muted">{t("demoAccounts")}</p>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => submit(undefined, { email: demo.passenger, password: demo.password })}>
              <Bus className="size-4" aria-hidden />
              {t("demoPassenger")}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => submit(undefined, { email: demo.driver, password: demo.password })}>
              <SteeringWheel className="size-4" aria-hidden />
              {t("demoDriver")}
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
