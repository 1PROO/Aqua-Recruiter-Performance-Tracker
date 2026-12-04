import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const progressFillVariants = cva("h-full rounded-full transition-[width] duration-150", {
  variants: {
    tone: {
      brand: "bg-brand-600",
      accent: "bg-accent-500",
      success: "bg-success",
      warning: "bg-warning",
      danger: "bg-danger",
    },
  },
  defaultVariants: {
    tone: "brand",
  },
});

const progressTrackVariants = cva(
  "border-border/60 bg-surface-subtle w-full min-w-0 overflow-hidden rounded-full border",
  {
    variants: {
      size: {
        sm: "h-2",
        md: "h-3",
      },
    },
    defaultVariants: {
      size: "md",
    },
  },
);

export interface ProgressBarProps
  extends VariantProps<typeof progressFillVariants>, VariantProps<typeof progressTrackVariants> {
  /** Current progress value. */
  value: number;
  /** Maximum value (defaults to 100). */
  max?: number;
  /** Optional visible label above the bar. */
  label?: string;
  /** Accessible label fallback when no visible label is rendered. */
  ariaLabel?: string;
  /** Show numeric "X / Y" summary beside the label. */
  showValue?: boolean;
  /** Custom formatted value text (e.g. "80% · 8 من 10"). */
  valueText?: string;
  /** Additional container classes. */
  className?: string;
}

/** Accessible progress indicator using brand/accent tokens and tabular numerals. */
export function ProgressBar({
  value,
  max = 100,
  label,
  ariaLabel,
  showValue = false,
  valueText,
  tone = "brand",
  size = "md",
  className,
}: ProgressBarProps) {
  const labelId = React.useId();
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const clampedValue = Number.isFinite(value) ? Math.min(Math.max(value, 0), safeMax) : 0;
  const percentage = Math.round((clampedValue / safeMax) * 100);
  const resolvedValueText = valueText ?? `${clampedValue} / ${safeMax}`;

  return (
    <div data-slot="progress-bar" className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      {(label || showValue) && (
        <div className="flex min-w-0 items-center justify-between gap-2 text-xs">
          {label ? (
            <span id={labelId} className="text-text truncate font-medium">
              {label}
            </span>
          ) : (
            <span />
          )}
          {showValue && (
            <span className="text-text-muted shrink-0 font-medium tabular-nums">
              {resolvedValueText}
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={clampedValue}
        aria-valuetext={valueText}
        aria-labelledby={label ? labelId : undefined}
        aria-label={!label ? (ariaLabel ?? resolvedValueText) : undefined}
        className={progressTrackVariants({ size })}
      >
        <div className={progressFillVariants({ tone })} style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}
