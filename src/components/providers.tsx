"use client";

import { ThemeProvider } from "next-themes";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";

export function Providers({ children, rtl }: { children: React.ReactNode; rtl: boolean }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
      <MotionConfig reducedMotion="user">
        {children}
        <Toaster position={rtl ? "top-left" : "top-right"} richColors closeButton dir={rtl ? "rtl" : "ltr"} />
      </MotionConfig>
    </ThemeProvider>
  );
}
