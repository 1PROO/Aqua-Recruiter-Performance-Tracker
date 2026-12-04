"use client";

import * as React from "react";
import { Check, Languages, Moon, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  toast,
} from "@/components/ui";
import { setLocaleAction } from "@/i18n/actions";
import type { Locale } from "@/i18n/config";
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

  React.useEffect(() => {
    document.documentElement.setAttribute("data-theme", activeTheme);
  }, [activeTheme]);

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

  return (
    <section className="flex min-w-0 flex-col gap-6">
      <header className="flex min-w-0 flex-col gap-1">
        <h1 className="text-text text-2xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-text-muted text-sm leading-relaxed">{t("subtitle")}</p>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <div className="bg-brand-50 text-brand-600 flex h-10 w-10 shrink-0 items-center justify-center rounded-md">
                <Languages className="h-5 w-5" aria-hidden="true" />
              </div>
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
              <div className="bg-brand-50 text-brand-600 flex h-10 w-10 shrink-0 items-center justify-center rounded-md">
                {activeTheme === "dark" ? (
                  <Moon className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Sun className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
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
