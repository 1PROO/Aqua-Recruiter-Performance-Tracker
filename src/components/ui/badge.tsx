import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-pill border px-2.5 py-1 text-xs leading-tight font-medium",
  {
    variants: {
      variant: {
        neutral: "border-border bg-surface-subtle text-text-muted",
        info: "border-transparent bg-info-bg text-info",
        brand: "border-transparent bg-brand-100 text-brand-700",
        accent: "border-transparent bg-accent-100 text-accent-700",
        success: "border-transparent bg-success-bg text-success",
        warning: "border-transparent bg-warning-bg text-warning",
        danger: "border-transparent bg-danger-bg text-danger",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface BadgeProps
  extends React.ComponentProps<"span">, VariantProps<typeof badgeVariants> {}

/** Semantic status pill built strictly on WCAG-AA paired tokens. */
export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { badgeVariants };
