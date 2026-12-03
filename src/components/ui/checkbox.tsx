"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

export interface CheckboxProps extends React.ComponentProps<typeof CheckboxPrimitive.Root> {
  /** Optional inline label wrapped inside a 44px touch target. */
  label?: string;
}

/** Accessible Radix Checkbox with a 44×44px mobile touch hit area. */
export function Checkbox({ className, label, id, disabled, ...props }: CheckboxProps) {
  const generatedId = React.useId();
  const checkboxId = id ?? generatedId;

  const control = (
    <span className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center">
      <CheckboxPrimitive.Root
        id={checkboxId}
        disabled={disabled}
        data-slot="checkbox"
        className={cn(
          "peer border-border-strong bg-surface shadow-card relative flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-sm border text-white",
          "transition-colors duration-150",
          "after:absolute after:-inset-3 after:content-['']",
          "hover:border-brand-600",
          "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
          "data-[state=checked]:border-brand-600 data-[state=checked]:bg-brand-600",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      >
        <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
          <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
    </span>
  );

  if (!label) {
    return control;
  }

  return (
    <label
      htmlFor={checkboxId}
      className={cn(
        "text-text inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm select-none",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      {control}
      <span className="min-w-0 leading-snug">{label}</span>
    </label>
  );
}
