import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import type { ReactNode } from "react";
import { AppToaster } from "@/components/ui";
import { getServerTheme } from "@/lib/theme/theme-server";
import "./globals.css";

const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-ibm-plex-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "أكوا — متابعة أداء التوظيف",
  description: "نظام متابعة أداء فريق التوظيف — أكوا تكنولوجي إنترناشيونال",
  icons: { icon: "/brand/aqua-icon.png" },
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
          {children}
          <AppToaster />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
