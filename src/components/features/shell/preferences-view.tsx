"use client";

import * as React from "react";
import {
  Check,
  CheckCircle2,
  Compass,
  Download,
  Languages,
  Moon,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  Sun,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  toast,
} from "@/components/ui";
import { setLocaleAction } from "@/i18n/actions";
import type { Locale } from "@/i18n/config";
import { usePwaInstall } from "@/lib/pwa/use-pwa-install";
import type { AppThemeMode } from "@/lib/theme/theme";
import { setThemeAction } from "@/lib/theme/theme-server";
import { cn } from "@/lib/utils";

export interface PreferencesViewProps {
  initialTheme: AppThemeMode;
}

/**
 * Shared preferences panel allowing every authenticated user to switch
 * interface language (Arabic RTL / English LTR) and color mode (Light / Dark).
 */
export function PreferencesView({ initialTheme }: PreferencesViewProps) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const t = useTranslations("common.preferences");
  const [activeTheme, setActiveTheme] = React.useState<AppThemeMode>(initialTheme);
  const [isPending, startTransition] = React.useTransition();
  const [isInstalling, setIsInstalling] = React.useState(false);
  const { canInstallPrompt, isInstalled, isIos, promptInstall } = usePwaInstall();

  React.useEffect(() => {
    document.documentElement.setAttribute("data-theme", activeTheme);
  }, [activeTheme]);

  async function handleInstallClick() {
    if (isInstalling || !canInstallPrompt) {
      return;
    }

    setIsInstalling(true);
    try {
      const outcome = await promptInstall();
      if (outcome === "accepted") {
        toast.success(t("pwa.installAcceptedToast"));
      } else if (outcome === "dismissed") {
        toast.info(t("pwa.installDismissedToast"));
      }
    } finally {
      setIsInstalling(false);
    }
  }

  function handleLocaleChange(nextLocale: Locale) {
    if (nextLocale === locale || isPending) {
      return;
    }

    startTransition(async () => {
      try {
        await setLocaleAction(nextLocale);
        toast.success(t("savedToast"));
        router.refresh();
      } catch {
        toast.error(t("title"));
      }
    });
  }

  function handleThemeChange(nextTheme: AppThemeMode) {
    if (nextTheme === activeTheme || isPending) {
      return;
    }

    const previousTheme = activeTheme;
    setActiveTheme(nextTheme);

    startTransition(async () => {
      try {
        await setThemeAction(nextTheme);
        toast.success(t("savedToast"));
        router.refresh();
      } catch {
        setActiveTheme(previousTheme);
      }
    });
  }

  const localeOptions: ReadonlyArray<{
    value: Locale;
    label: string;
    description: string;
  }> = [
    {
      value: "ar",
      label: t("arabicLabel"),
      description: t("arabicDescription"),
    },
    {
      value: "en",
      label: t("englishLabel"),
      description: t("englishDescription"),
    },
  ];

  const themeOptions: ReadonlyArray<{
    value: AppThemeMode;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      value: "light",
      label: t("lightLabel"),
      description: t("lightDescription"),
      icon: Sun,
    },
    {
      value: "dark",
      label: t("darkLabel"),
      description: t("darkDescription"),
      icon: Moon,
    },
  ];

  const iosInstallSteps: ReadonlyArray<{
    stepNumber: string;
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      stepNumber: "1",
      title: t("pwa.iosSteps.step1Title"),
      description: t("pwa.iosSteps.step1Description"),
      icon: Compass,
    },
    {
      stepNumber: "2",
      title: t("pwa.iosSteps.step2Title"),
      description: t("pwa.iosSteps.step2Description"),
      icon: Share,
    },
    {
      stepNumber: "3",
      title: t("pwa.iosSteps.step3Title"),
      description: t("pwa.iosSteps.step3Description"),
      icon: PlusSquare,
    },
    {
      stepNumber: "4",
      title: t("pwa.iosSteps.step4Title"),
      description: t("pwa.iosSteps.step4Description"),
      icon: CheckCircle2,
    },
  ];

  return (
    <section className="flex min-w-0 flex-col gap-6">
      <header className="flex min-w-0 flex-col gap-1">
        <h1 className="text-text text-2xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-text-muted text-sm leading-relaxed">{t("subtitle")}</p>
      </header>

      <Card className="min-w-0">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-2.5">
              <Smartphone className="text-brand-600 mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <CardTitle>{t("pwa.title")}</CardTitle>
                <CardDescription>{t("pwa.description")}</CardDescription>
              </div>
            </div>

            {isInstalled ? (
              <Badge variant="success" className="shrink-0">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t("pwa.installedBadge")}</span>
              </Badge>
            ) : canInstallPrompt ? (
              <Badge variant="brand" className="shrink-0">
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t("pwa.readyBadge")}</span>
              </Badge>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {isInstalled ? (
            <div className="border-border bg-success-bg/50 text-text flex items-center gap-3 rounded-md border px-4 py-3 text-sm">
              <CheckCircle2 className="text-success h-5 w-5 shrink-0" aria-hidden="true" />
              <p className="min-w-0 leading-relaxed">{t("pwa.installedNote")}</p>
            </div>
          ) : (
            <>
              {canInstallPrompt && (
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    variant="primary"
                    loading={isInstalling}
                    onClick={handleInstallClick}
                    className="w-full sm:w-auto"
                  >
                    <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t("pwa.installButton")}</span>
                  </Button>
                </div>
              )}

              {!canInstallPrompt && !isIos && (
                <div className="border-border bg-surface-subtle flex items-start gap-3 rounded-md border px-4 py-3">
                  <MoreVertical
                    className="text-brand-600 mt-0.5 h-5 w-5 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="text-text text-sm font-semibold">
                      {t("pwa.androidFallbackTitle")}
                    </p>
                    <p className="text-text-muted text-xs leading-relaxed">
                      {t("pwa.androidFallbackDescription")}
                    </p>
                  </div>
                </div>
              )}
            </>
          )}

          <div
            className={cn(
              "flex flex-col gap-3 rounded-lg border p-4",
              isIos && !isInstalled
                ? "border-brand-600 bg-brand-50/40"
                : "border-border bg-surface-subtle/60",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Compass className="text-brand-600 h-4 w-4 shrink-0" aria-hidden="true" />
                <h4 className="text-text text-sm font-semibold">{t("pwa.iosGuideTitle")}</h4>
              </div>
              <Badge variant={isIos ? "brand" : "neutral"} className="shrink-0">
                {t("pwa.iosGuideBadge")}
              </Badge>
            </div>

            <ol className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {iosInstallSteps.map((step) => {
                const StepIcon = step.icon;
                return (
                  <li
                    key={step.stepNumber}
                    className="border-border bg-surface flex min-w-0 items-start gap-3 rounded-md border p-3"
                  >
                    <span className="bg-brand-100 text-brand-700 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums">
                      {step.stepNumber}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <div className="flex items-center gap-1.5">
                        <StepIcon className="text-brand-600 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="text-text text-sm font-medium">{step.title}</span>
                      </div>
                      <p className="text-text-muted text-xs leading-relaxed">{step.description}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <Languages className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
              <div className="min-w-0">
                <CardTitle>{t("languageTitle")}</CardTitle>
                <CardDescription>{t("languageDescription")}</CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-3">
            {localeOptions.map((option) => {
              const selected = locale === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  disabled={isPending}
                  aria-pressed={selected}
                  onClick={() => handleLocaleChange(option.value)}
                  className={cn(
                    "flex min-h-14 w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-md border px-4 py-3 text-start transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60",
                    selected
                      ? "border-brand-600 bg-brand-50 text-text"
                      : "border-border bg-surface hover:border-border-strong hover:bg-surface-subtle text-text",
                  )}
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-sm font-semibold">{option.label}</span>
                    <span className="text-text-muted text-xs">{option.description}</span>
                  </div>
                  {selected && (
                    <Badge variant="brand" className="shrink-0">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t("activeBadge")}</span>
                    </Badge>
                  )}
                </button>
              );
            })}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <div className="flex items-center gap-2.5">
              {activeTheme === "dark" ? (
                <Moon className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
              ) : (
                <Sun className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <CardTitle>{t("themeTitle")}</CardTitle>
                <CardDescription>{t("themeDescription")}</CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-3">
            {themeOptions.map((option) => {
              const selected = activeTheme === option.value;
              const Icon = option.icon;
              return (
                <button
                  key={option.value}
                  type="button"
                  disabled={isPending}
                  aria-pressed={selected}
                  onClick={() => handleThemeChange(option.value)}
                  className={cn(
                    "flex min-h-14 w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-md border px-4 py-3 text-start transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60",
                    selected
                      ? "border-brand-600 bg-brand-50 text-text"
                      : "border-border bg-surface hover:border-border-strong hover:bg-surface-subtle text-text",
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Icon
                      className={cn(
                        "h-5 w-5 shrink-0",
                        selected ? "text-brand-600" : "text-text-muted",
                      )}
                      aria-hidden="true"
                    />
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-sm font-semibold">{option.label}</span>
                      <span className="text-text-muted text-xs">{option.description}</span>
                    </div>
                  </div>
                  {selected && (
                    <Badge variant="brand" className="shrink-0">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t("activeBadge")}</span>
                    </Badge>
                  )}
                </button>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
