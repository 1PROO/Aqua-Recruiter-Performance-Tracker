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
      role="status"
      className={cn(
        "border-border-strong bg-surface flex min-w-0 flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-4 py-8 text-center sm:px-6 sm:py-10",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="rounded-pill bg-brand-50 text-brand-600 flex h-12 w-12 shrink-0 items-center justify-center"
      >
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <div className="flex w-full max-w-sm min-w-0 flex-col gap-1.5">
        <h3 className="text-text min-w-0 text-base leading-snug font-semibold break-words">
          {resolvedTitle}
        </h3>
        {description && (
          <p className="text-text-muted min-w-0 text-sm leading-relaxed break-words">
            {description}
          </p>
        )}
      </div>
      {action ? (
        <div className="min-w-0 pt-1">{action}</div>
      ) : onAction ? (
        <div className="min-w-0 pt-1">
          <Button variant="primary" onClick={onAction}>
            {resolvedActionLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
