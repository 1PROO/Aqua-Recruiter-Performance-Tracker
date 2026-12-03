"use client";

import * as React from "react";
import { Inbox, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export interface EmptyStateProps {
  /** Lucide icon displayed above the message. */
  icon?: LucideIcon;
  /** Primary empty-state guidance heading (defaults to ui.emptyTitle). */
  title?: string;
  /** Optional single-sentence guidance explaining the next step. */
  description?: string;
  /** Label for the primary CTA button (defaults to ui.emptyAction when onAction is set). */
  actionLabel?: string;
  /** Click handler for the optional primary CTA button. */
  onAction?: () => void;
  /** Optional custom action node (e.g., Next.js Link wrapped in Button asChild). */
  action?: React.ReactNode;
  /** Additional container classes. */
  className?: string;
}

/** Calm empty-state card with decorative Lucide icon, guidance, and optional primary CTA. */
export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  actionLabel,
  onAction,
  action,
  className,
}: EmptyStateProps) {
  const t = useTranslations("ui");
  const resolvedTitle = title ?? t("emptyTitle");
  const resolvedActionLabel = actionLabel ?? t("emptyAction");

  return (
    <div
      data-slot="empty-state"
      className={cn(
        "border-border-strong bg-surface flex min-w-0 flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-6 py-10 text-center",
        className,
      )}
    >
      <div className="rounded-pill bg-brand-50 text-brand-600 flex h-12 w-12 items-center justify-center">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <div className="flex max-w-sm min-w-0 flex-col gap-1">
        <h3 className="text-text text-base font-semibold">{resolvedTitle}</h3>
        {description && <p className="text-text-muted text-sm leading-relaxed">{description}</p>}
      </div>
      {action ? (
        <div className="pt-1">{action}</div>
      ) : onAction ? (
        <div className="pt-1">
          <Button variant="primary" onClick={onAction}>
            {resolvedActionLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
