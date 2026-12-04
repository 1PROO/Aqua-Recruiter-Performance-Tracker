import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  registerPwaListeners,
  resetPwaStoreForTesting,
  usePwaInstall,
} from "./use-pwa-install";

describe("usePwaInstall", () => {
  const originalUserAgent = window.navigator.userAgent;
  const originalMaxTouchPoints = window.navigator.maxTouchPoints;
  const originalMatchMedia = window.matchMedia;

  function setNavigatorProp<K extends keyof Navigator>(key: K, value: Navigator[K]) {
    Object.defineProperty(window.navigator, key, {
      configurable: true,
      value,
    });
  }

  function mockStandaloneMatchMedia(matches: boolean) {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === "(display-mode: standalone)" ? matches : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  }

  beforeEach(() => {
    resetPwaStoreForTesting();
    mockStandaloneMatchMedia(false);
    setNavigatorProp("userAgent", "Mozilla/5.0 (Linux; Android 14) Chrome/125.0 Mobile");
    setNavigatorProp("maxTouchPoints", 0);
    Object.defineProperty(window.navigator, "standalone", {
      configurable: true,
      value: undefined,
    });
  });

  afterEach(() => {
    resetPwaStoreForTesting();
    window.matchMedia = originalMatchMedia;
    setNavigatorProp("userAgent", originalUserAgent);
    setNavigatorProp("maxTouchPoints", originalMaxTouchPoints);
    Object.defineProperty(window.navigator, "standalone", {
      configurable: true,
      value: undefined,
    });
  });

  it("captures beforeinstallprompt and triggers accepted install flow", async () => {
    const cleanup = registerPwaListeners();
    const { result } = renderHook(() => usePwaInstall());

    expect(result.current.canInstallPrompt).toBe(false);
    expect(result.current.isInstalled).toBe(false);

    const promptMock = vi.fn().mockResolvedValue(undefined);
    const promptEvent = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(promptEvent, {
      platforms: ["web"],
      prompt: promptMock,
      userChoice: Promise.resolve({ outcome: "accepted" as const, platform: "web" }),
    });

    act(() => {
      window.dispatchEvent(promptEvent);
    });

    expect(promptEvent.defaultPrevented).toBe(true);
    expect(result.current.canInstallPrompt).toBe(true);

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.promptInstall();
    });

    expect(promptMock).toHaveBeenCalledTimes(1);
    expect(outcome).toBe("accepted");
    expect(result.current.canInstallPrompt).toBe(false);
    expect(result.current.isInstalled).toBe(true);

    cleanup();
  });

  it("handles dismissed prompt and unavailable prompt cleanly", async () => {
    const cleanup = registerPwaListeners();
    const { result } = renderHook(() => usePwaInstall());

    await expect(result.current.promptInstall()).resolves.toBe("unavailable");

    const promptMock = vi.fn().mockResolvedValue(undefined);
    const promptEvent = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(promptEvent, {
      platforms: ["web"],
      prompt: promptMock,
      userChoice: Promise.resolve({ outcome: "dismissed" as const, platform: "web" }),
    });

    act(() => {
      window.dispatchEvent(promptEvent);
    });

    expect(result.current.canInstallPrompt).toBe(true);

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.promptInstall();
    });

    expect(outcome).toBe("dismissed");
    expect(result.current.canInstallPrompt).toBe(false);
    expect(result.current.isInstalled).toBe(false);

    cleanup();
  });

  it("detects standalone mode from matchMedia, navigator.standalone, and appinstalled event", () => {
    mockStandaloneMatchMedia(true);
    const { result, rerender } = renderHook(() => usePwaInstall());
    expect(result.current.isInstalled).toBe(true);
    expect(result.current.canInstallPrompt).toBe(false);

    mockStandaloneMatchMedia(false);
    Object.defineProperty(window.navigator, "standalone", {
      configurable: true,
      value: true,
    });
    rerender();
    expect(result.current.isInstalled).toBe(true);

    Object.defineProperty(window.navigator, "standalone", {
      configurable: true,
      value: false,
    });
    const cleanup = registerPwaListeners();
    rerender();
    expect(result.current.isInstalled).toBe(false);

    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(result.current.isInstalled).toBe(true);

    cleanup();
  });

  it("detects iOS Safari and iPadOS devices accurately", () => {
    const { result: androidResult } = renderHook(() => usePwaInstall());
    expect(androidResult.current.isIos).toBe(false);

    setNavigatorProp(
      "userAgent",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15",
    );
    const { result: iphoneResult } = renderHook(() => usePwaInstall());
    expect(iphoneResult.current.isIos).toBe(true);

    setNavigatorProp(
      "userAgent",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15",
    );
    setNavigatorProp("maxTouchPoints", 5);
    const { result: ipadResult } = renderHook(() => usePwaInstall());
    expect(ipadResult.current.isIos).toBe(true);
  });
});
