import type { MetadataRoute } from "next";
import { PWA_BACKGROUND_COLOR, PWA_THEME_COLOR } from "@/lib/pwa/use-pwa-install";

/** Web app manifest enabling standalone PWA installation on mobile and desktop. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "أكوا — متابعة أداء التوظيف",
    short_name: "أكوا للتوظيف",
    description: "نظام متابعة أداء فريق التوظيف — أكوا تكنولوجي إنترناشيونال",
    start_url: "/",
    display: "standalone",
    dir: "rtl",
    lang: "ar",
    background_color: PWA_BACKGROUND_COLOR,
    theme_color: PWA_THEME_COLOR,
    icons: [
      {
        src: "/brand/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/brand/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/brand/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
