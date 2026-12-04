import * as React from "react";

/** Theme & background colors used in Next.js manifest and viewport metadata. */
export const PWA_THEME_COLOR = "#0b50a2";
export const PWA_BACKGROUND_COLOR = "#f8fafc";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: readonly string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt(): Promise<void>;
}

export type PwaInstallOutcome = "accepted" | "dismissed" | "unavailable";

export interface UsePwaInstallResult {
  canInstallPrompt: boolean;
  isInstalled: boolean;
  isIos: boolean;
  promptInstall: () => Promise<PwaInstallOutcome>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installedViaEvent = false;
let activeListenersCount = 0;
let teardownActiveListeners: (() => void) | null = null;
const subscribers = new Set<() => void>();

function notifySubscribers(): void {
  for (const subscriber of subscribers) {
    subscriber();
  }
}

function subscribe(callback: () => void): () => void {
  subscribers.add(callback);
  return () => {
    subscribers.delete(callback);
  };
}

export function detectStandalone(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const nav = window.navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) {
    return true;
  }

  if (typeof window.matchMedia === "function") {
    return window.matchMedia("(display-mode: standalone)").matches;
  }

  return false;
}

export function detectIos(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const ua = window.navigator.userAgent ?? "";
  if (/iphone|ipad|ipod/i.test(ua)) {
    return true;
  }

  // iPadOS 13+ reports a Macintosh user agent with touch points.
  return /macintosh/i.test(ua) && window.navigator.maxTouchPoints > 1;
}

function isBeforeInstallPromptEvent(event: Event): event is BeforeInstallPromptEvent {
  return (
    "prompt" in event &&
    typeof (event as Partial<BeforeInstallPromptEvent>).prompt === "function" &&
    "userChoice" in event
  );
}

/**
 * Registers global window listeners to capture `beforeinstallprompt` and
 * `appinstalled` events into the module-level PWA store.
 * Returns a cleanup function that detaches listeners when the last caller unmounts.
 */
export function registerPwaListeners(): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  activeListenersCount += 1;

  if (activeListenersCount === 1 && !teardownActiveListeners) {
    const handleBeforeInstallPrompt = (event: Event) => {
      if (!isBeforeInstallPromptEvent(event)) {
        return;
      }
      event.preventDefault();
      deferredPrompt = event;
      notifySubscribers();
    };

    const handleAppInstalled = () => {
      deferredPrompt = null;
      installedViaEvent = true;
      notifySubscribers();
    };

    const mediaQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(display-mode: standalone)")
        : null;
    const handleDisplayModeChange = () => {
      notifySubscribers();
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    mediaQuery?.addEventListener?.("change", handleDisplayModeChange);

    teardownActiveListeners = () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      mediaQuery?.removeEventListener?.("change", handleDisplayModeChange);
    };
  }

  let released = false;
  return () => {
    if (released) {
      return;
    }
    released = true;
    activeListenersCount = Math.max(0, activeListenersCount - 1);
    if (activeListenersCount === 0 && teardownActiveListeners) {
      teardownActiveListeners();
      teardownActiveListeners = null;
    }
  };
}

/** Triggers the captured browser install prompt if available. */
export async function promptInstall(): Promise<PwaInstallOutcome> {
  if (!deferredPrompt) {
    return "unavailable";
  }

  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  notifySubscribers();

  await promptEvent.prompt();
  const choice = await promptEvent.userChoice;

  if (choice.outcome === "accepted") {
    installedViaEvent = true;
  }

  notifySubscribers();
  return choice.outcome;
}

/** Resets module-level PWA store state for deterministic unit tests. */
export function resetPwaStoreForTesting(): void {
  deferredPrompt = null;
  installedViaEvent = false;
  activeListenersCount = 0;
  if (teardownActiveListeners) {
    teardownActiveListeners();
    teardownActiveListeners = null;
  }
  notifySubscribers();
}

function getIsInstalledSnapshot(): boolean {
  return installedViaEvent || detectStandalone();
}

function getCanInstallSnapshot(): boolean {
  return deferredPrompt !== null && !getIsInstalledSnapshot();
}

function getIsIosSnapshot(): boolean {
  return detectIos();
}

function getServerFalse(): boolean {
  return false;
}

/** React hook exposing installability state and prompt trigger from the module store. */
export function usePwaInstall(): UsePwaInstallResult {
  const isInstalled = React.useSyncExternalStore(
    subscribe,
    getIsInstalledSnapshot,
    getServerFalse,
  );
  const canInstallPrompt = React.useSyncExternalStore(
    subscribe,
    getCanInstallSnapshot,
    getServerFalse,
  );
  const isIos = React.useSyncExternalStore(subscribe, getIsIosSnapshot, getServerFalse);

  return {
    canInstallPrompt,
    isInstalled,
    isIos,
    promptInstall,
  };
}
