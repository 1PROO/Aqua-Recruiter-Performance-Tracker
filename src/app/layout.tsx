import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import type { ReactNode } from "react";
import { PwaRegistrar } from "@/components/features/shell/pwa-registrar";
import { AppToaster } from "@/components/ui";
import { PWA_THEME_COLOR } from "@/lib/pwa/use-pwa-install";
import { getServerTheme } from "@/lib/theme/theme-server";
import "./globals.css";

const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-ibm-plex-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: PWA_THEME_COLOR,
};

export const metadata: Metadata = {
  title: "أكوا — متابعة أداء التوظيف",
  description: "نظام متابعة أداء فريق التوظيف — أكوا تكنولوجي إنترناشيونال",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "أكوا للتوظيف",
  },
  icons: {
    icon: [
      { url: "/brand/aqua-icon.png" },
      { url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/brand/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [locale, messages, theme] = await Promise.all([
    getLocale(),
    getMessages(),
    getServerTheme(),
  ]);
  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <html
      lang={locale}
      dir={dir}
      data-theme={theme}
      className={ibmPlexSansArabic.variable}
      suppressHydrationWarning
    >
      <body className="bg-bg text-text min-h-dvh overflow-x-clip font-sans antialiased">
        <NextIntlClientProvider messages={messages} locale={locale}>
          <PwaRegistrar />
          {children}
          <AppToaster />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
