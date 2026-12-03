"use client";

import * as React from "react";
import { Switch as SwitchPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

export interface SwitchProps extends React.ComponentProps<typeof SwitchPrimitive.Root> {
  /** Optional inline label paired with a 44px touch target. */
  label?: string;
}

/** Accessible Radix Switch with RTL-aware thumb animation and 44px touch height. */
export function Switch({ className, label, id, disabled, ...props }: SwitchProps) {
  const generatedId = React.useId();
  const switchId = id ?? generatedId;

  const control = (
    <span className="inline-flex min-h-11 shrink-0 items-center justify-center">
      <SwitchPrimitive.Root
        id={switchId}
        disabled={disabled}
        data-slot="switch"
        className={cn(
          "peer rounded-pill bg-border-strong shadow-card relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center border border-transparent p-0.5",
          "transition-colors duration-150",
          "after:absolute after:-inset-2.5 after:content-['']",
          "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
          "data-[state=checked]:bg-brand-600",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      >
        <SwitchPrimitive.Thumb
          data-slot="switch-thumb"
          className={cn(
            "rounded-pill bg-surface shadow-card pointer-events-none block h-5 w-5 transition-transform duration-150",
            "translate-x-0 data-[state=checked]:translate-x-5 rtl:data-[state=checked]:-translate-x-5",
          )}
        />
      </SwitchPrimitive.Root>
    </span>
  );

  if (!label) {
    return control;
  }

  return (
    <label
      htmlFor={switchId}
      className={cn(
        "text-text inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm select-none",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      {control}
      <span className="min-w-0 leading-snug">{label}</span>
    </label>
  );
}
