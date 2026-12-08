"use client";

import { FileDown, FileSpreadsheet, Sparkles, Square, Volume2 } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ReportStats } from "@/lib/report-stats";
import { speak, stopSpeaking } from "@/hooks/use-speech";
import { Badge, Button, Card } from "@/components/ui";
import { api } from "@/lib/utils";

/** Supprime les caractères de contrôle bidirectionnels (sinon jsPDF affiche des carrés) */
const clean = (s: string) => s.replace(/[‎‏؜‪-‮⁦-⁩]/g, "");

async function loadFont(url: string) {
  const buf = await (await fetch(url)).arrayBuffer();
  let binary = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export function AdminReport() {
  const t = useTranslations("admin");
  const te = useTranslations("errors");
  const locale = useLocale();
  const format = useFormatter();
  const [data, setData] = useState<{ stats: ReportStats; summary: string | null; source: "ai" | "local" | null } | null>(null);
  const [loading, setLoading] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryLang, setSummaryLang] = useState(locale);
  const [speaking, setSpeaking] = useState(false);

  // Étape 1 : le rapport chiffré
  const generate = async () => {
    setLoading(true);
    const res = await api<{ stats: ReportStats; summary: null; source: null }>(`/api/admin/rapport`);
    setLoading(false);
    if (!res.ok) return toast.error(te(res.error as never));
    setData(res.data);
  };

  // Étape 2 : le résumé IA dans la langue choisie
  const summarize = async () => {
    setSummaryLoading(true);
    stopSpeaking();
    setSpeaking(false);
    const res = await api<{ stats: ReportStats; summary: string; source: "ai" | "local" }>(`/api/admin/rapport?summary=1&locale=${summaryLang}`);
    setSummaryLoading(false);
    if (!res.ok) return toast.error(te(res.error as never));
    setData(res.data);
  };

  const headers = [t("col.line"), t("col.delays"), t("col.avgDelay"), t("col.crowded"), t("col.breakdowns"), t("col.other"), t("col.peaks"), t("col.now")];
  const rows = (stats: ReportStats) =>
    stats.lines.map((l) => [`${l.code} · ${l.name}`, l.delays, `${l.avgDelay} min`, l.crowded, l.breakdowns, l.otherIssues, l.peakHours.map((h) => `${h}h`).join(" ") || "—", l.liveDelay ? `+${l.liveDelay} min` : "0"]);

  const exportCsv = async () => {
    if (!data) return;
    const Papa = (await import("papaparse")).default;
    const csv = Papa.unparse({ fields: headers, data: rows(data.stats).map((r) => r.map(String)) });
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `winbus-rapport-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const exportPdf = async () => {
    if (!data) return;
    const { jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const rtl = locale === "ar";
    const [regular, bold] = await Promise.all([loadFont("/fonts/NotoSansArabic-Regular.ttf"), loadFont("/fonts/NotoSansArabic-Bold.ttf")]);
    doc.addFileToVFS("NotoArabic.ttf", regular);
    doc.addFont("NotoArabic.ttf", "Noto", "normal");
    doc.addFileToVFS("NotoArabic-Bold.ttf", bold);
    doc.addFont("NotoArabic-Bold.ttf", "Noto", "bold");
    doc.setFont("Noto", "bold");
    const W = doc.internal.pageSize.getWidth();
    const M = 40;
    const x = rtl ? W - M : M;
    const align = rtl ? "right" : "left";

    // Bandeau
    doc.setFillColor(29, 78, 216);
    doc.rect(0, 0, W, 70, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text(clean(t("pdfTitle")), x, 38, { align });
    doc.setFont("Noto", "normal");
    doc.setFontSize(10);
    doc.text(clean(t("pdfGenerated", { date: format.dateTime(data.stats.generatedAt, { dateStyle: "long", timeStyle: "short" }) })), x, 56, { align });

    // Résumé (si généré) : aligné selon sa propre langue
    doc.setTextColor(11, 27, 58);
    let y = 100;
    if (data.summary) {
      const sRtl = /[\u0600-\u06FF]/.test(data.summary);
      const sx = sRtl ? W - M : M;
      doc.setFont("Noto", "bold");
      doc.setFontSize(13);
      doc.text(clean(t("pdfSummary")), x, y, { align });
      doc.setFont("Noto", "normal");
      doc.setFontSize(10.5);
      const lines = doc.splitTextToSize(clean(data.summary), W - 2 * M);
      doc.text(lines, sx, y + 20, { align: sRtl ? "right" : "left", lineHeightFactor: 1.5 });
      y = y + 20 + lines.length * 16 + 20;
    }

    // Graphique : signalements par jour
    doc.setFont("Noto", "bold");
    doc.setFontSize(13);
    doc.text(clean(t("daily")), x, y, { align });
    y += 14;
    const chartH = 120;
    const max = Math.max(1, ...data.stats.daily.map((d) => d.total));
    const barW = (W - 2 * M) / data.stats.daily.length;
    doc.setDrawColor(217, 227, 246);
    doc.line(M, y + chartH, W - M, y + chartH);
    data.stats.daily.forEach((d, i) => {
      const h = (d.total / max) * (chartH - 18);
      const bx = M + i * barW + barW * 0.2;
      doc.setFillColor(37, 125, 224);
      doc.roundedRect(bx, y + chartH - h, barW * 0.6, h, 3, 3, "F");
      doc.setFont("Noto", "normal");
      doc.setFontSize(9);
      doc.setTextColor(85, 101, 138);
      doc.text(String(d.total), bx + barW * 0.3, y + chartH - h - 4, { align: "center" });
      doc.text(d.day, bx + barW * 0.3, y + chartH + 12, { align: "center" });
    });
    y += chartH + 36;

    // Tableau par ligne
    doc.setTextColor(11, 27, 58);
    doc.setFont("Noto", "bold");
    doc.setFontSize(13);
    doc.text(clean(t("byLine")), x, y, { align });
    autoTable(doc, {
      startY: y + 10,
      head: [headers.map(clean)],
      body: rows(data.stats).map((r) => r.map((c) => clean(String(c)))),
      styles: { font: "Noto", fontSize: 9, halign: rtl ? "right" : "left", textColor: [11, 27, 58] },
      headStyles: { fillColor: [29, 78, 216], textColor: 255, fontStyle: "bold", font: "Noto" },
      alternateRowStyles: { fillColor: [238, 243, 255] },
      margin: { left: M, right: M },
      // Le texte arabe est déjà dans le bon sens : on empêche jsPDF de le retourner
      didParseCell: (hook) => {
        hook.cell.styles.font = "Noto";
      },
    });
    const pages = doc.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p);
      doc.setFont("Noto", "normal");
      doc.setFontSize(8);
      doc.setTextColor(120, 130, 150);
      doc.text(clean(`${t("pdfFooter")} · ${p}/${pages}`), W / 2, doc.internal.pageSize.getHeight() - 20, { align: "center" });
    }
    doc.save(`winbus-rapport-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const listen = () => {
    if (!data?.summary) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(speak(data.summary, summaryLang, () => setSpeaking(false)));
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Sparkles className="size-5 text-primary" aria-hidden />
            {t("reportTitle")}
          </h2>
          <p className="text-sm text-muted">{t("reportSubtitle")}</p>
        </div>
        <Button onClick={generate} loading={loading}>
          {loading ? t("generating") : t("generate")}
        </Button>
      </div>
      {data && (
        <>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={exportPdf}>
              <FileDown className="size-4" aria-hidden />
              {t("pdf")}
            </Button>
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <FileSpreadsheet className="size-4" aria-hidden />
              {t("csv")}
            </Button>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-semibold">{t("daily")}</p>
              <div className="h-48" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.stats.daily} margin={{ top: 6, right: 4, left: -20, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: "var(--muted)" }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "var(--muted)" }} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip cursor={{ fill: "var(--surface-2)" }} contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12, color: "var(--fg)" }} />
                    <Bar dataKey="total" fill="#257de0" radius={[4, 4, 0, 0]} minPointSize={2} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="overflow-x-auto">
              <p className="mb-2 text-sm font-semibold">{t("byLine")}</p>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-muted">
                    {headers.slice(0, 5).map((h) => (
                      <th key={h} className="px-2 py-1.5 text-start font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows(data.stats).map((r) => (
                    <tr key={String(r[0])} className="border-b border-border last:border-0">
                      {r.slice(0, 5).map((c, i) => (
                        <td key={i} className="px-2 py-1.5">
                          {c}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
            <div className="mb-3 flex flex-wrap items-end gap-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-semibold">
                  <Sparkles className="size-4 text-primary" aria-hidden />
                  {t("summaryTitle")}
                </p>
                <p className="text-xs text-muted">{t("summaryHint")}</p>
              </div>
              <label className="text-sm">
                <span className="mb-1 block text-xs font-medium">{t("summaryLang")}</span>
                <select value={summaryLang} onChange={(e) => setSummaryLang(e.target.value)} className="rounded-xl border border-border bg-surface px-3 py-2 text-sm">
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                  <option value="ar">العربية</option>
                </select>
              </label>
              <Button size="sm" onClick={summarize} loading={summaryLoading}>
                {summaryLoading ? t("generating") : t("summaryButton")}
              </Button>
            </div>
            {data.summary && (
              <>
                <Badge tone={data.source === "ai" ? "primary" : "neutral"} className="mb-2">
                  {data.source === "ai" ? t("aiSource") : t("localSource")}
                </Badge>
                <p className="text-sm leading-relaxed" dir={/[\u0600-\u06FF]/.test(data.summary) ? "rtl" : "ltr"} lang={summaryLang}>
                  {data.summary}
                </p>
                <Button variant="outline" size="sm" className="mt-3" onClick={listen}>
                  {speaking ? <Square className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
                  {t("listen")}
                </Button>
              </>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
