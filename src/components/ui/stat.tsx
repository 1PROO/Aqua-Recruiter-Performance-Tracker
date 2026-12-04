import * as React from "react";
import { Minus, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge, type BadgeProps } from "./badge";
import { Skeleton } from "./skeleton";

export type StatDeltaTone = "positive" | "negative" | "neutral";

export interface StatDelta {
  value: string;
  tone?: StatDeltaTone;
}

export interface StatProps {
  /** Metric label shown at the top of the card. */
  title: string;
  /** Primary metric value (rendered with tabular-nums). */
  value: React.ReactNode;
  /** Optional denominator or contextual subtitle (e.g. "80% · 8 من 10"). */
  subtitle?: React.ReactNode;
  /** Optional delta badge (string or structured value + tone). */
  delta?: string | StatDelta;
  /** Optional tone override when passing delta as a plain string. */
  deltaTone?: StatDeltaTone;
  /** Optional decorative Lucide icon. */
  icon?: LucideIcon;
  /** Show matching skeleton placeholders to prevent CLS. */
  loading?: boolean;
  /** Additional container classes. */
  className?: string;
}

const DELTA_BADGE_VARIANT: Record<StatDeltaTone, BadgeProps["variant"]> = {
  positive: "success",
  negative: "danger",
  neutral: "neutral",
};

const DELTA_ICON: Record<StatDeltaTone, LucideIcon> = {
  positive: TrendingUp,
  negative: TrendingDown,
  neutral: Minus,
};

/** Metric summary card with tabular numerals, optional denominator, delta badge, and skeleton state. */
export function Stat({
  title,
  value,
  subtitle,
  delta,
  deltaTone,
  icon: Icon,
  loading = false,
  className,
}: StatProps) {
  if (loading) {
    return (
      <div
        data-slot="stat"
        aria-busy="true"
        className={cn(
          "border-border bg-surface shadow-card flex min-w-0 flex-col gap-3 rounded-lg border p-4 sm:p-5",
          className,
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-9 w-9 rounded-md" />
        </div>
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-4 w-32" />
      </div>
    );
  }

  const resolvedDelta: StatDelta | null =
    typeof delta === "string"
      ? { value: delta, tone: deltaTone ?? "neutral" }
      : delta
        ? { value: delta.value, tone: delta.tone ?? deltaTone ?? "neutral" }
        : null;

  const tone = resolvedDelta?.tone ?? "neutral";
  const DeltaIcon = DELTA_ICON[tone];

  return (
    <div
      data-slot="stat"
      className={cn(
        "border-border bg-surface text-text shadow-card flex min-w-0 flex-col gap-2.5 rounded-lg border p-4 sm:p-5",
        className,
      )}
    >
      <div className="flex min-w-0 items-start justify-between gap-3">
        <span className="text-text-muted min-w-0 text-sm leading-snug font-medium">{title}</span>
        {Icon && (
          <span className="bg-brand-50 text-brand-600 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2">
        <div className="text-text text-2xl leading-tight font-bold tabular-nums sm:text-3xl">
          {value}
        </div>
        {resolvedDelta && (
          <Badge variant={DELTA_BADGE_VARIANT[tone]} className="tabular-nums">
            <DeltaIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{resolvedDelta.value}</span>
          </Badge>
        )}
      </div>

      {subtitle && (
        <p className="text-text-muted min-w-0 text-xs leading-normal tabular-nums">{subtitle}</p>
      )}
    </div>
  );
}
