"use client";

import * as React from "react";
import { Label as LabelPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

export interface LabelProps extends React.ComponentProps<typeof LabelPrimitive.Root> {
  /** Mark field visually as required. */
  required?: boolean;
}

/** Accessible form label built on Radix Label. */
export function Label({ className, required, children, ...props }: LabelProps) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        "text-text inline-flex items-center gap-1 text-sm leading-snug font-medium select-none",
        "peer-disabled:cursor-not-allowed peer-disabled:opacity-60",
        className,
      )}
      {...props}
    >
      <span>{children}</span>
      {required && (
        <span className="text-danger" aria-hidden="true">
          *
        </span>
      )}
    </LabelPrimitive.Root>
  );
}
