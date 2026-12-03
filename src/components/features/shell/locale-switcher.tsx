"use client";

import * as React from "react";
import { Languages } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui";
import { setLocaleAction } from "@/i18n/actions";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

export interface LocaleSwitcherProps {
  className?: string;
  variant?: "ghost" | "secondary";
}

/**
 * Toggles between Arabic (RTL) and English (LTR) via server action + router refresh.
 */
export function LocaleSwitcher({ className, variant = "ghost" }: LocaleSwitcherProps) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const t = useTranslations("common.language");
  const [isPending, startTransition] = React.useTransition();

  const nextLocale: Locale = locale === "ar" ? "en" : "ar";

  function handleToggle() {
    startTransition(async () => {
      await setLocaleAction(nextLocale);
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      variant={variant}
      size="sm"
      loading={isPending}
      onClick={handleToggle}
      aria-label={`${t("switchTo")}: ${t(nextLocale)}`}
      className={cn("min-h-11 shrink-0 cursor-pointer gap-1.5", className)}
    >
      {!isPending && <Languages className="h-4 w-4" aria-hidden="true" />}
      <span>{t(nextLocale)}</span>
    </Button>
  );
}
