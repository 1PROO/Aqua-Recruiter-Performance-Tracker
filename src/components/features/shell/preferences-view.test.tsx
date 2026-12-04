import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import commonAr from "../../../../messages/common.ar.json";
import { PreferencesView } from "./preferences-view";

const { refreshMock, usePwaInstallMock, promptInstallMock } = vi.hoisted(() => ({
  refreshMock: vi.fn(),
  promptInstallMock: vi.fn(),
  usePwaInstallMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

vi.mock("@/i18n/actions", () => ({
  setLocaleAction: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/theme/theme-server", () => ({
  setThemeAction: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/pwa/use-pwa-install", async () => {
  const actual = await vi.importActual<typeof import("@/lib/pwa/use-pwa-install")>(
    "@/lib/pwa/use-pwa-install",
  );
  return {
    ...actual,
    usePwaInstall: usePwaInstallMock,
  };
});

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  vi.clearAllMocks();
  promptInstallMock.mockResolvedValue("accepted");
  usePwaInstallMock.mockReturnValue({
    canInstallPrompt: false,
    isInstalled: false,
    isIos: false,
    promptInstall: promptInstallMock,
  });
});

function renderPreferences() {
  return render(
    <NextIntlClientProvider locale="ar" messages={commonAr}>
      <PreferencesView initialTheme="light" />
    </NextIntlClientProvider>,
  );
}

describe("PreferencesView", () => {
  it("renders install button when browser prompt is available and triggers promptInstall", async () => {
    usePwaInstallMock.mockReturnValue({
      canInstallPrompt: true,
      isInstalled: false,
      isIos: false,
      promptInstall: promptInstallMock,
    });

    renderPreferences();

    expect(screen.getByText(commonAr.common.preferences.pwa.title)).toBeTruthy();
    expect(screen.getByText(commonAr.common.preferences.pwa.readyBadge)).toBeTruthy();

    const installButton = screen.getByRole("button", {
      name: commonAr.common.preferences.pwa.installButton,
    });
    fireEvent.click(installButton);

    await waitFor(() => {
      expect(promptInstallMock).toHaveBeenCalledTimes(1);
    });
  });

  it("renders standalone installed badge and hides install CTA when already installed", () => {
    usePwaInstallMock.mockReturnValue({
      canInstallPrompt: false,
      isInstalled: true,
      isIos: false,
      promptInstall: promptInstallMock,
    });

    renderPreferences();

    expect(screen.getByText(commonAr.common.preferences.pwa.installedBadge)).toBeTruthy();
    expect(screen.getByText(commonAr.common.preferences.pwa.installedNote)).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: commonAr.common.preferences.pwa.installButton }),
    ).toBeNull();
  });

  it("renders Android/Desktop fallback tip, 4-step iPhone Safari guide, and existing toggles", () => {
    renderPreferences();

    expect(screen.getByText(commonAr.common.preferences.pwa.androidFallbackTitle)).toBeTruthy();
    expect(screen.getByText(commonAr.common.preferences.pwa.iosGuideTitle)).toBeTruthy();
    expect(
      screen.getByText(commonAr.common.preferences.pwa.iosSteps.step1Title),
    ).toBeTruthy();
    expect(
      screen.getByText(commonAr.common.preferences.pwa.iosSteps.step2Title),
    ).toBeTruthy();
    expect(
      screen.getByText(commonAr.common.preferences.pwa.iosSteps.step3Title),
    ).toBeTruthy();
    expect(
      screen.getByText(commonAr.common.preferences.pwa.iosSteps.step4Title),
    ).toBeTruthy();

    // Existing language & theme toggles remain intact
    expect(screen.getByText(commonAr.common.preferences.languageTitle)).toBeTruthy();
    expect(screen.getByText(commonAr.common.preferences.themeTitle)).toBeTruthy();
    expect(screen.getByRole("button", { name: /الوضع الداكن/i })).toBeTruthy();
  });
});
