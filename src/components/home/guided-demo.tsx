"use client";

import { Bus, ExternalLink, Map as MapIcon, Mic, MonitorPlay, Pause, Play, Route, Siren, SteeringWheel } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { speak, stopSpeaking } from "@/hooks/use-speech";
import { buttonClasses } from "@/components/ui";
import { cn } from "@/lib/utils";

type Chapter = { title: string; text: string; href: string };
const ICONS = [MapIcon, Route, Siren, Mic, SteeringWheel, MonitorPlay];
const DURATION = 9000;

/** Démo guidée façon vidéo : chapitres cliquables, barre de progression et narration vocale */
export function GuidedDemo({ videoUrl }: { videoUrl?: string | null }) {
  const t = useTranslations("landing");
  const locale = useLocale();
  const chapters = t.raw("chapters") as Chapter[];
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const started = useRef(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  const go = useCallback(
    (i: number, autoplay = playing) => {
      setCurrent(i);
      setProgress(0);
      started.current = Date.now();
      if (autoplay) speak(`${chapters[i].title}. ${chapters[i].text}`, locale);
    },
    [chapters, locale, playing],
  );

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      const p = Math.min(1, (Date.now() - started.current) / DURATION);
      setProgress(p);
      if (p >= 1) {
        if (current < chapters.length - 1) go(current + 1, true);
        else {
          setPlaying(false);
          stopSpeaking();
        }
      }
    }, 100);
    return () => clearInterval(timer);
  }, [playing, current, chapters.length, go]);

  useEffect(() => () => stopSpeaking(), []);

  const toggle = () => {
    if (playing) {
      setPlaying(false);
      stopSpeaking();
    } else {
      setPlaying(true);
      started.current = Date.now() - progress * DURATION;
      speak(`${chapters[current].title}. ${chapters[current].text}`, locale);
    }
  };

  const Icon = ICONS[current] ?? Bus;
  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <div className="animated-border overflow-hidden p-1.5">
        {videoUrl ? (
          <video ref={videoRef} src={videoUrl} controls className="aspect-video w-full rounded-[1.2rem] bg-black" />
        ) : (
          <div className="relative aspect-video overflow-hidden rounded-[1.2rem] bg-gradient-to-br from-[#0b1b3a] via-[#1d4ed8] to-[#0891b2] text-white">
            <div className="grid-overlay absolute inset-0 opacity-40" aria-hidden />
            <AnimatePresence mode="wait">
              <motion.div key={current} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.45 }} className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
                <motion.span animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 3 }} className="grid size-20 place-items-center rounded-3xl bg-white/15 backdrop-blur">
                  <Icon className="size-10" aria-hidden />
                </motion.span>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-white/70">
                  {current + 1} / {chapters.length}
                </p>
                <h3 className="text-2xl font-bold sm:text-3xl">{chapters[current].title}</h3>
                <p className="max-w-lg text-sm text-white/85 sm:text-base">{chapters[current].text}</p>
              </motion.div>
            </AnimatePresence>
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-black/30 p-3 backdrop-blur">
              <button type="button" onClick={toggle} className="grid size-10 place-items-center rounded-full bg-white text-[#1d4ed8]" aria-label={playing ? t("pause") : t("play")}>
                {playing ? <Pause className="size-5" /> : <Play className="size-5" />}
              </button>
              <div className="flex h-1.5 flex-1 gap-1" aria-hidden>
                {chapters.map((_, i) => (
                  <div key={i} className="h-full flex-1 overflow-hidden rounded-full bg-white/25">
                    <div className="h-full rounded-full bg-white transition-[width] duration-100" style={{ width: i < current ? "100%" : i === current ? `${progress * 100}%` : "0%" }} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
      <ol className="space-y-2">
        {chapters.map((c, i) => {
          const I = ICONS[i] ?? Bus;
          return (
            <li key={c.title}>
              <button
                type="button"
                onClick={() => go(i)}
                className={cn("flex w-full items-center gap-3 rounded-2xl border p-3 text-start transition", i === current ? "border-primary bg-primary/10" : "border-border bg-surface hover:bg-surface-2")}
                aria-current={i === current ? "step" : undefined}
              >
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", i === current ? "bg-primary text-white" : "bg-surface-2 text-primary")}>
                  <I className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <span className="block truncate text-sm font-semibold">{c.title}</span>
                </span>
              </button>
            </li>
          );
        })}
        <li>
          <Link href={chapters[current].href} className={buttonClasses("primary", "md", "w-full")}>
            <ExternalLink className="size-4" aria-hidden />
            {t("tryIt")}
          </Link>
        </li>
      </ol>
    </div>
  );
}
