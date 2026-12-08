"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Alert, Button, Field, Input } from "@/components/ui";
import { CodeInput } from "./code-input";
import { api } from "@/lib/utils";

/** Mot de passe oublié : 1) e-mail → code   2) code + nouveau mot de passe */
export function ForgotForm() {
  const t = useTranslations("auth");
  const te = useTranslations("errors");
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const sendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await api<{ demoCode?: string }>("/api/auth/mot-de-passe-oublie", { body: { email } });
    setLoading(false);
    if (!res.ok) return setError(res.error === "wait_resend" ? te("wait_resend", { seconds: Number(res.data?.seconds ?? 60) }) : te(res.error as never));
    setDemoCode(res.data.demoCode ?? null);
    setStep(2);
  };

  const reset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirm) return setError(te("password_mismatch"));
    setLoading(true);
    const res = await api("/api/auth/reinitialiser", { body: { email, code, password, confirm } });
    setLoading(false);
    if (!res.ok) return setError(te(res.error as never));
    setDone(true);
    setTimeout(() => router.push("/connexion"), 1500);
  };

  if (done) return <Alert tone="success">{t("resetDone")}</Alert>;

  return step === 1 ? (
    <form onSubmit={sendCode} className="space-y-4">
      <Field label={t("email")} htmlFor="email">
        <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      {error && <Alert tone="danger">{error}</Alert>}
      <Button type="submit" className="w-full" loading={loading}>
        {t("sendCode")}
      </Button>
      <p className="text-center text-sm">
        <Link href="/connexion" className="font-semibold text-primary hover:underline">
          {t("submitLogin")}
        </Link>
      </p>
    </form>
  ) : (
    <form onSubmit={reset} className="space-y-4">
      <p className="text-center text-sm text-muted">{t("verifySubtitle", { email })}</p>
      {demoCode && <Alert tone="warning">{t("demoCode", { code: demoCode })}</Alert>}
      <Field label={t("code")} htmlFor="code">
        <CodeInput value={code} onChange={setCode} label={t("code")} />
      </Field>
      <Field label={t("password")} htmlFor="password" hint={t("passwordHint")}>
        <Input id="password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Field label={t("confirmPassword")} htmlFor="confirm">
        <Input id="confirm" type="password" autoComplete="new-password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </Field>
      {error && <Alert tone="danger">{error}</Alert>}
      <Button type="submit" className="w-full" loading={loading} disabled={code.length !== 6}>
        {t("reset")}
      </Button>
    </form>
  );
}
