"use client";

import { animate, useInView } from "motion/react";
import { useEffect, useRef } from "react";

/** Nombre qui défile jusqu'à sa valeur quand il apparaît à l'écran */
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const shown = useRef(0);
  useEffect(() => {
    if (!inView || !ref.current) return;
    const controls = animate(shown.current, value, {
      duration: 1.2,
      ease: "easeOut",
      onUpdate: (v) => {
        shown.current = v;
        if (ref.current) ref.current.textContent = String(Math.round(v));
      },
    });
    return () => controls.stop();
  }, [inView, value]);
  return <span ref={ref}>0</span>;
}
