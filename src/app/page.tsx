import Link from "next/link";
import QRCode from "qrcode";
import { desc, eq } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import {
  AlertTriangle,
  BarChart3,
  BellRing,
  BrainCircuit,
  CalendarClock,
  Check,
  ChevronDown,
  Clock,
  EyeOff,
  FileText,
  GraduationCap,
  HeartHandshake,
  Lock,
  Map as MapIcon,
  Mic,
  Route,
  ShieldCheck,
  Siren,
  SteeringWheel,
  TrendingDown,
  UserCheck,
  Users,
  Briefcase,
  Accessibility,
  Cpu,
  Building2,
  Scale,
  Server,
  Globe2,
  Radio,
  LayoutDashboard,
  Database,
} from "lucide-react";
import { Hero } from "@/components/home/hero";
import { GuidedDemo } from "@/components/home/guided-demo";
import { Section } from "@/components/home/section";
import { Reveal } from "@/components/motion/reveal";
import { LineBadge, buttonClasses } from "@/components/ui";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { reviews, users } from "@/lib/db/schema";
import { liveSnapshot, recentReports } from "@/lib/data";
import { stopName } from "@/lib/network";
import { appUrl } from "@/lib/mail";
import { startOfDay } from "@/lib/time";

export const dynamic = "force-dynamic";

type Item = { title: string; text: string };

export default async function HomePage() {
  const t = await getTranslations("landing");
  const tr = await getTranslations("reportTypes");
  const ts = await getTranslations("status");
  const locale = await getLocale();
  const user = await getSessionUser();
  const snap = await liveSnapshot();
  const reports = await recentReports(30);
  const reportsToday = reports.filter((r) => r.createdAt >= startOfDay(snap.now)).length;
  const db = await getDb();
  const approved = await db
    .select({ id: reviews.id, rating: reviews.rating, comment: reviews.comment, name: users.name })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .where(eq(reviews.status, "approved"))
    .orderBy(desc(reviews.createdAt))
    .limit(3);
  const qr = await QRCode.toDataURL(appUrl(), { margin: 1, width: 320, color: { dark: "#0b1b3a", light: "#ffffff" } });
  const teamName = process.env.NEXT_PUBLIC_TEAM_NAME || "WinBus DZ";
  const members = (process.env.NEXT_PUBLIC_TEAM_MEMBERS || "Akli").split(",").map((m) => m.trim()).filter(Boolean);

  // Fil en direct : état des lignes + derniers signalements
  const ticker = [
    ...snap.network.lines.map((l) => {
      const st = snap.states[l.id];
      if (st?.disruption) return { color: l.color, code: l.code, text: tr(st.disruption) };
      if (st && st.delay.minutes > 0) return { color: l.color, code: l.code, text: st.delay.source === "reported" ? ts("delayReported", { minutes: st.delay.minutes }) : ts("delayPredicted", { minutes: st.delay.minutes }) };
      if (st?.crowded) return { color: l.color, code: l.code, text: ts("crowded") };
      return { color: l.color, code: l.code, text: ts("normal") };
    }),
    ...reports.slice(0, 6).map((r) => {
      const l = snap.network.lines.find((x) => x.id === r.lineId);
      const s = snap.network.stops.find((x) => x.id === r.stopId);
      return { color: l?.color ?? "#1d4ed8", code: l?.code ?? "?", text: `${tr(r.type)}${r.delayMinutes ? ` +${r.delayMinutes} min` : ""}${s ? ` · ${stopName(s, locale)}` : ""}` };
    }),
  ];

  const problems = t.raw("problems") as Item[];
  const steps = t.raw("steps") as Item[];
  const ai = t.raw("ai") as Item[];
  const trust = t.raw("trust") as Item[];
  const audiences = t.raw("audiences") as Item[];
  const impact = t.raw("impact") as Item[];
  const roadmap = t.raw("roadmap") as { when: string; text: string }[];
  const faq = [...(t.raw("faq") as { q: string; a: string }[]), ...(t.raw("faqExtra") as { q: string; a: string }[])];
  const gpsPoints = t.raw("gpsPoints") as string[];
  const sensorPoints = t.raw("sensorPoints") as string[];
  const b2g = t.raw("b2g") as Item[];
  const law = t.raw("law") as Item[];
  const b2gIcons = [LayoutDashboard, FileText, Cpu, Database];
  const lawIcons = [Scale, Server, Globe2, BrainCircuit];
  const problemIcons = [Clock, AlertTriangle, Route, BarChart3];
  const stepIcons = [MapIcon, Route, Siren];
  const aiIcons = [BrainCircuit, Mic, Siren, FileText];
  const trustIcons = [ShieldCheck, UserCheck, Lock, EyeOff];
  const audienceIcons = [GraduationCap, Briefcase, Accessibility, SteeringWheel];
  const impactIcons = [TrendingDown, BarChart3, HeartHandshake];

  return (
    <>
      <Hero network={snap.network} reportsToday={reportsToday} loggedIn={Boolean(user && user.status === "active")} />

      {/* Fil en direct */}
      <div className="border-y border-border bg-surface/70 py-3" aria-label={t("tickerTitle")}>
        <div className="flex overflow-hidden" dir="ltr">
          <div className="flex shrink-0 animate-marquee gap-8 pe-8">
            {[...ticker, ...ticker].map((item, i) => (
              <span key={i} className="flex shrink-0 items-center gap-2 text-sm" aria-hidden={i >= ticker.length}>
                <LineBadge code={item.code} color={item.color} className="h-6 min-w-6 text-xs" />
                <span className="font-medium">{item.text}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Problème */}
      <Section kicker={t("problemKicker")} title={t("problemTitle")} lead={t("problemLead")}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {problems.map((p, i) => {
            const Icon = problemIcons[i];
            return (
              <Reveal key={p.title} delay={i * 0.08}>
                <div className="card h-full p-5 transition hover:-translate-y-1">
                  <span className="mb-3 grid size-11 place-items-center rounded-2xl bg-danger/10 text-danger">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="font-bold">{p.title}</h3>
                  <p className="mt-1 text-sm text-muted">{p.text}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </Section>

      {/* Solution en 3 étapes */}
      <div className="relative overflow-hidden bg-gradient-to-b from-transparent via-primary/5 to-transparent">
        <Section kicker={t("solutionKicker")} title={t("solutionTitle")}>
          <ol className="grid gap-5 lg:grid-cols-3">
            {steps.map((s, i) => {
              const Icon = stepIcons[i];
              return (
                <Reveal key={s.title} delay={i * 0.12}>
                  <li className="animated-border h-full p-6">
                    <div className="mb-4 flex items-center gap-3">
                      <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-primary to-primary-2 text-white shadow-lg shadow-primary/30">
                        <Icon className="size-6" aria-hidden />
                      </span>
                      <span className="text-5xl font-black text-primary/15">{i + 1}</span>
                    </div>
                    <h3 className="text-lg font-bold">{s.title}</h3>
                    <p className="mt-2 text-sm text-muted">{s.text}</p>
                  </li>
                </Reveal>
              );
            })}
          </ol>
        </Section>
      </div>

      {/* Innovation : GPS du chauffeur */}
      <Section kicker={t("gpsKicker")} title={t("gpsTitle")}>
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <Reveal>
            <p className="text-lg text-muted">{t("gpsText")}</p>
            <ul className="mt-6 space-y-3">
              {gpsPoints.map((p) => (
                <li key={p} className="flex items-start gap-3">
                  <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-success/15 text-success">
                    <Check className="size-4" aria-hidden />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.15}>
            <div className="relative mx-auto aspect-square max-w-sm overflow-hidden rounded-full">
              <div className="absolute inset-0 animate-[spin_18s_linear_infinite] rounded-full border-2 border-dashed border-primary/30" aria-hidden />
              <div className="absolute inset-10 animate-[spin_12s_linear_infinite_reverse] rounded-full border-2 border-dashed border-primary-2/40" aria-hidden />
              <div className="absolute inset-0 grid place-items-center">
                <div className="relative grid size-36 place-items-center rounded-[2rem] bg-gradient-to-br from-primary to-primary-2 text-white shadow-2xl shadow-primary/40">
                  <SteeringWheel className="size-16" aria-hidden />
                  <span className="absolute -end-2 -top-2 grid size-10 place-items-center rounded-full bg-success text-white shadow-lg">
                    <span className="absolute inset-0 animate-ping rounded-full bg-success/50" aria-hidden />
                    <BellRing className="relative size-5" aria-hidden />
                  </span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </Section>

      {/* Innovation : capteur en gare (IoT) */}
      <Section kicker={t("sensorKicker")} title={t("sensorTitle")}>
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <Reveal className="order-2 lg:order-1">
            <div className="relative mx-auto max-w-sm rounded-[2rem] border border-border bg-surface p-6 shadow-xl">
              <div className="flex items-center gap-3">
                <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-primary to-primary-2 text-white">
                  <Cpu className="size-7" aria-hidden />
                </span>
                <div>
                  <p className="font-bold">ESP32 + RFID</p>
                  <p className="text-xs text-muted">Gare multimodale Bouhinoun</p>
                </div>
                <span className="ms-auto flex items-center gap-1 text-xs font-semibold text-success">
                  <Radio className="size-4 animate-pulse" aria-hidden />
                  ON
                </span>
              </div>
              <div className="mt-5 space-y-2 font-mono text-xs" dir="ltr">
                <p className="rounded-lg bg-surface-2 px-3 py-2">📡 BUS U · badge 04A1B2C3</p>
                <p className="rounded-lg bg-surface-2 px-3 py-2">⏱ +6 min → ETA corrigé</p>
                <p className="rounded-lg bg-success/10 px-3 py-2 text-success">✓ 200 OK · voyageurs prévenus</p>
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="order-1 lg:order-2">
            <p className="text-lg text-muted">{t("sensorText")}</p>
            <ul className="mt-6 space-y-3">
              {sensorPoints.map((p) => (
                <li key={p} className="flex items-start gap-3">
                  <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-primary/12 text-primary">
                    <Check className="size-4" aria-hidden />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Section>

      {/* IA */}
      <div className="relative overflow-hidden bg-[#0b1b3a] text-white">
        <div className="grid-overlay absolute inset-0 opacity-30" aria-hidden />
        <Section kicker={t("aiKicker")} title={t("aiTitle")} className="[&_h2]:text-white">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ai.map((a, i) => {
              const Icon = aiIcons[i];
              return (
                <Reveal key={a.title} delay={i * 0.08}>
                  <div className="h-full rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur transition hover:bg-white/10">
                    <span className="mb-3 grid size-11 place-items-center rounded-2xl bg-cyan-400/15 text-cyan-300">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <h3 className="font-bold">{a.title}</h3>
                    <p className="mt-1 text-sm text-white/75">{a.text}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </Section>
      </div>

      {/* Pour qui */}
      <Section kicker={t("forKicker")} title={t("forTitle")}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {audiences.map((a, i) => {
            const Icon = audienceIcons[i];
            return (
              <Reveal key={a.title} delay={i * 0.08}>
                <div className="card h-full p-5">
                  <Icon className="mb-3 size-8 text-primary" aria-hidden />
                  <h3 className="font-bold">{a.title}</h3>
                  <p className="mt-1 text-sm text-muted">{a.text}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </Section>

      {/* Démo guidée */}
      <Section id="demo" kicker={t("demoKicker")} title={t("demoTitle")} lead={t("demoLead")}>
        <GuidedDemo videoUrl={process.env.NEXT_PUBLIC_DEMO_VIDEO_URL || null} />
      </Section>

      {/* Confiance */}
      <Section kicker={t("trustKicker")} title={t("trustTitle")}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {trust.map((a, i) => {
            const Icon = trustIcons[i];
            return (
              <Reveal key={a.title} delay={i * 0.08}>
                <div className="card h-full p-5">
                  <span className="mb-3 grid size-11 place-items-center rounded-2xl bg-success/12 text-success">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="font-bold">{a.title}</h3>
                  <p className="mt-1 text-sm text-muted">{a.text}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </Section>

      {/* Offre institutions (B2G) */}
      <Section kicker={t("b2gKicker")} title={t("b2gTitle")} lead={t("b2gLead")}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {b2g.map((a, i) => {
            const Icon = b2gIcons[i];
            return (
              <Reveal key={a.title} delay={i * 0.08}>
                <div className="animated-border h-full p-5">
                  <span className="mb-3 grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="font-bold">{a.title}</h3>
                  <p className="mt-1 text-sm text-muted">{a.text}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
        <Reveal delay={0.2}>
          <p className="mx-auto mt-6 flex max-w-3xl items-start gap-3 rounded-2xl bg-primary/8 p-4 text-sm">
            <Building2 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            {t("modelNote")}
          </p>
        </Reveal>
      </Section>

      {/* Conformité à la loi algérienne */}
      <Section kicker={t("lawKicker")} title={t("lawTitle")}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {law.map((a, i) => {
            const Icon = lawIcons[i];
            return (
              <Reveal key={a.title} delay={i * 0.08}>
                <div className="card h-full p-5">
                  <span className="mb-3 grid size-11 place-items-center rounded-2xl bg-success/12 text-success">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="font-bold">{a.title}</h3>
                  <p className="mt-1 text-sm text-muted">{a.text}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
        <p className="mt-6 text-center">
          <Link href="/confidentialite" className={buttonClasses("outline")}>
            <ShieldCheck className="size-4" aria-hidden />
            {t("lawLink")}
          </Link>
        </p>
      </Section>

      {/* Impact et feuille de route */}
      <Section kicker={t("impactKicker")} title={t("impactTitle")}>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            {impact.map((a, i) => {
              const Icon = impactIcons[i];
              return (
                <Reveal key={a.title} delay={i * 0.08}>
                  <div className="card flex gap-4 p-5">
                    <Icon className="size-7 shrink-0 text-primary" aria-hidden />
                    <div>
                      <h3 className="font-bold">{a.title}</h3>
                      <p className="mt-1 text-sm text-muted">{a.text}</p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
          <Reveal delay={0.1}>
            <ol className="card relative space-y-6 border-s-0 p-6">
              {roadmap.map((r, i) => (
                <li key={r.when} className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-primary-2 font-bold text-white">{i + 1}</span>
                  <div>
                    <p className="flex items-center gap-2 font-bold">
                      <CalendarClock className="size-4 text-primary" aria-hidden />
                      {r.when}
                    </p>
                    <p className="text-sm text-muted">{r.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </Section>

      {/* Avis */}
      <Section kicker={t("reviewsTitle")} title={t("reviewsTitle")}>
        {approved.length ? (
          <div className="grid gap-4 md:grid-cols-3">
            {approved.map((r) => (
              <figure key={r.id} className="card p-5">
                <p className="text-amber-400" aria-label={`${r.rating}/5`}>
                  {"★".repeat(r.rating)}
                </p>
                <blockquote className="mt-2 text-sm">« {r.comment} »</blockquote>
                <figcaption className="mt-3 text-sm font-semibold">{r.name.split(" ")[0]}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="text-center text-muted">{t("reviewsEmpty")}</p>
        )}
        <p className="mt-6 text-center">
          <Link href="/avis" className={buttonClasses("outline")}>
            {t("seeReviews")}
          </Link>
        </p>
      </Section>

      {/* FAQ */}
      <Section kicker={t("faqKicker")} title={t("faqTitle")}>
        <div className="mx-auto max-w-3xl space-y-3">
          {faq.map((f) => (
            <details key={f.q} className="card group p-0 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer items-center justify-between gap-3 p-5 font-semibold">
                {f.q}
                <ChevronDown className="size-5 shrink-0 transition group-open:rotate-180" aria-hidden />
              </summary>
              <p className="px-5 pb-5 text-sm text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>

      {/* Équipe */}
      <Section kicker={t("teamKicker")} title={t("teamTitle", { name: teamName })} lead={t("teamLead")}>
        <div className="flex flex-wrap justify-center gap-4">
          {members.map((m, i) => (
            <Reveal key={m} delay={i * 0.06}>
              <div className="card flex w-40 flex-col items-center gap-2 p-5 text-center">
                <span className="grid size-16 place-items-center rounded-full bg-gradient-to-br from-primary to-primary-2 text-2xl font-black text-white">{m.slice(0, 1).toUpperCase()}</span>
                <p className="font-semibold">{m}</p>
                <Users className="size-4 text-muted" aria-hidden />
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Appel final + QR */}
      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#0b1b3a] via-[#1d4ed8] to-[#0891b2] p-8 text-white sm:p-12">
            <div className="grid-overlay absolute inset-0 opacity-30" aria-hidden />
            <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
              <div>
                <h2 className="text-3xl font-black sm:text-4xl">{t("ctaTitle")}</h2>
                <p className="mt-3 max-w-xl text-white/85">{t("ctaText")}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/carte" className={buttonClasses("secondary", "lg", "bg-white text-[#1d4ed8] hover:bg-white/90")}>
                    <MapIcon className="size-5" aria-hidden />
                    {t("ctaMap")}
                  </Link>
                  <Link href="/inscription" className={buttonClasses("outline", "lg", "border-white/40 bg-transparent text-white hover:bg-white/10")}>
                    {t("ctaSignup")}
                  </Link>
                </div>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt={t("qrAlt")} className="mx-auto w-44 rounded-2xl bg-white p-2 shadow-2xl" />
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
