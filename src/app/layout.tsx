import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import "@fontsource-variable/outfit";
import "@fontsource-variable/noto-sans-arabic";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { isRtl } from "@/i18n/config";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/layout/navbar";
import { BottomTabs } from "@/components/layout/bottom-tabs";
import { Footer } from "@/components/layout/footer";
import { PwaSetup } from "@/components/layout/pwa-setup";
import { getSessionUser } from "@/lib/auth";
import { adminPath } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("app");
  return {
    title: { default: `${t("name")} · ${t("tagline")}`, template: `%s · ${t("name")}` },
    description: t("description"),
    applicationName: t("name"),
    appleWebApp: { capable: true, title: t("name"), statusBarStyle: "default" },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1d4ed8" },
    { media: "(prefers-color-scheme: dark)", color: "#050b1a" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  const rtl = isRtl(locale);
  const user = await getSessionUser().catch(() => null);
  const navUser = user && user.status === "active" ? { name: user.name, role: user.role } : null;
  const adminBase = user?.role === "admin" && user.mfa ? adminPath() : null;

  return (
    <html lang={locale} dir={rtl ? "rtl" : "ltr"} className="h-full antialiased" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider>
          <Providers rtl={rtl}>
            <Navbar user={navUser} adminBase={adminBase} />
            <main id="contenu" className={navUser ? "flex-1 pb-20 lg:pb-0" : "flex-1"}>
              {children}
            </main>
            <Footer />
            {navUser && navUser.role !== "admin" && <BottomTabs role={navUser.role} />}
            <PwaSetup />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
