"use client";

import { ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Alert, Button, Field, Input } from "@/components/ui";
import { CodeInput } from "@/components/auth/code-input";
import { api } from "@/lib/utils";

/** Connexion administrateur en 2 étapes : mot de passe puis code reçu par e-mail */
export function AdminLogin({ base }: { base: string }) {
  const t = useTranslations("auth");
  const te = useTranslations("errors");
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const first = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await api<{ demoCode?: string }>("/api/auth/admin", { body: { email, password } });
    setLoading(false);
    if (!res.ok) return setError(te(res.error as never));
    setDemoCode(res.data.demoCode ?? null);
    setStep(2);
  };

  const second = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await api("/api/auth/admin-verification", { body: { email, code } });
    setLoading(false);
    if (!res.ok) return setError(te(res.error as never));
    router.replace(base);
    router.refresh();
  };

  return step === 1 ? (
    <form onSubmit={first} className="space-y-4">
      <Field label={t("email")} htmlFor="email">
        <Input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label={t("password")} htmlFor="password">
        <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      {error && <Alert tone="danger">{error}</Alert>}
      <Button type="submit" className="w-full" loading={loading}>
        {t("submitLogin")}
      </Button>
    </form>
  ) : (
    <form onSubmit={second} className="space-y-4">
      <div className="flex flex-col items-center gap-2 text-center">
        <ShieldCheck className="size-10 text-primary" aria-hidden />
        <p className="font-semibold">{t("admin2faTitle")}</p>
        <p className="text-sm text-muted">{t("admin2faSubtitle")}</p>
      </div>
      {demoCode && <Alert tone="warning">{t("demoCode", { code: demoCode })}</Alert>}
      <Field label={t("code")} htmlFor="code">
        <CodeInput value={code} onChange={setCode} label={t("code")} />
      </Field>
      {error && <Alert tone="danger">{error}</Alert>}
      <Button type="submit" className="w-full" loading={loading} disabled={code.length !== 6}>
        {t("verify")}
      </Button>
    </form>
  );
}
