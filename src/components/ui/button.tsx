import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 rounded-md font-medium select-none",
    "cursor-pointer transition-colors duration-150 ease-[cubic-bezier(0.2,0,0,1)]",
    "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
    "disabled:cursor-not-allowed disabled:opacity-50",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        primary: "bg-brand-600 text-white shadow-card hover:bg-brand-700 active:bg-brand-700",
        secondary:
          "border border-border-strong bg-surface text-text shadow-card hover:bg-surface-subtle",
        ghost: "bg-transparent text-text hover:bg-surface-subtle",
        danger: "bg-danger text-white shadow-card hover:opacity-90 active:opacity-95",
        icon: "bg-transparent text-text hover:bg-surface-subtle",
      },
      size: {
        default: "min-h-11 px-4 py-2 text-sm",
        sm: "min-h-11 px-3 py-1.5 text-sm",
        lg: "min-h-12 px-6 py-3 text-base",
        icon: "h-11 w-11 min-h-11 min-w-11 p-0",
      },
    },
    compoundVariants: [
      {
        variant: "icon",
        size: "default",
        className: "h-11 w-11 min-h-11 min-w-11 p-0",
      },
      {
        variant: "icon",
        size: "sm",
        className: "h-11 w-11 min-h-11 min-w-11 p-0",
      },
      {
        variant: "icon",
        size: "lg",
        className: "h-12 w-12 min-h-12 min-w-12 p-0",
      },
    ],
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  /** Render as child element via Radix Slot (single element child required). */
  asChild?: boolean;
  /** Disable interactions and show a loading spinner. */
  loading?: boolean;
}

/** Accessible, token-driven button primitive with 44px minimum touch targets. */
export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);
  const Comp = asChild ? Slot.Root : "button";

  if (asChild) {
    return (
      <Comp
        data-slot="button"
        aria-busy={loading || undefined}
        aria-disabled={isDisabled || undefined}
        className={cn(
          buttonVariants({ variant, size }),
          isDisabled && "pointer-events-none cursor-not-allowed opacity-50",
          className,
        )}
        {...props}
      >
        {children}
      </Comp>
    );
  }

  return (
    <Comp
      data-slot="button"
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {!(loading && variant === "icon") && children}
    </Comp>
  );
}

export { buttonVariants };
