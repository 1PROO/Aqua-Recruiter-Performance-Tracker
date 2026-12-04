"use client";

import * as React from "react";
import { registerPwaListeners } from "@/lib/pwa/use-pwa-install";

/**
 * Registers the pass-through Service Worker and global PWA install listeners
 * once at the application root.
 */
export function PwaRegistrar() {
  React.useEffect(() => {
    const cleanup = registerPwaListeners();

    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker?.register("/sw.js").catch(() => {
        // Ignore service worker registration errors on unsupported or restricted contexts.
      });
    }

    return cleanup;
  }, []);

  return null;
}
