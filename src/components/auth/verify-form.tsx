"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Alert, Button, Field } from "@/components/ui";
import { CodeInput } from "./code-input";
import { api } from "@/lib/utils";

export function VerifyForm() {
  const t = useTranslations("auth");
  const te = useTranslations("errors");
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const [demoCode, setDemoCode] = useState(params.get("demo"));
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [wait, setWait] = useState(60);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await api<{ next: string }>("/api/auth/verification", { body: { email, code } });
    setLoading(false);
    if (!res.ok) return setError(te(res.error as never));
    router.push(res.data.next === "login" ? "/connexion" : res.data.next === "space" ? "/espace" : "/attente");
    router.refresh();
  };

  const resend = async () => {
    setError(null);
    const res = await api<{ demoCode?: string }>("/api/auth/renvoyer-code", { body: { email, purpose: "verify" } });
    if (!res.ok) return setError(res.error === "wait_resend" ? te("wait_resend", { seconds: Number(res.data?.seconds ?? 60) }) : te(res.error as never));
    setInfo(t("codeSent"));
    if (res.data.demoCode) setDemoCode(res.data.demoCode);
    setWait(60);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-center text-sm text-muted">{t("verifySubtitle", { email })}</p>
      {demoCode && <Alert tone="warning">{t("demoCode", { code: demoCode })}</Alert>}
      <Field label={t("code")} htmlFor="code">
        <CodeInput value={code} onChange={setCode} label={t("code")} />
      </Field>
      {error && <Alert tone="danger">{error}</Alert>}
      {info && <Alert tone="success">{info}</Alert>}
      <Button type="submit" className="w-full" loading={loading} disabled={code.length !== 6}>
        {t("verify")}
      </Button>
      <Button type="button" variant="ghost" className="w-full" onClick={resend} disabled={wait > 0}>
        {wait > 0 ? t("resendIn", { seconds: wait }) : t("resend")}
      </Button>
    </form>
  );
}
