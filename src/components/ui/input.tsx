"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Label } from "./label";

export interface InputProps extends React.ComponentProps<"input"> {
  /** Visible label associated with the input. */
  label?: string;
  /** Optional helper text linked via aria-describedby. */
  helperText?: string;
  /** Validation error message linked via aria-describedby and role="alert". */
  error?: string;
  /** Optional className for the outer field wrapper. */
  containerClassName?: string;
}

/** Token-driven text input with accessible label, helper text, and error linkage. */
export function Input({
  className,
  containerClassName,
  type = "text",
  id,
  label,
  helperText,
  error,
  required,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...props
}: InputProps) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;

  const describedBy =
    [ariaDescribedBy, error ? errorId : undefined, helperText ? helperId : undefined]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", containerClassName)}>
      {label && (
        <Label htmlFor={inputId} required={required}>
          {label}
        </Label>
      )}
      <input
        id={inputId}
        type={type}
        required={required}
        aria-invalid={ariaInvalid ?? (error ? true : undefined)}
        aria-describedby={describedBy}
        data-slot="input"
        className={cn(
          "bg-surface text-text shadow-card min-h-11 w-full min-w-0 rounded-md border px-3 py-2 text-sm",
          "placeholder:text-text-muted transition-colors duration-150",
          "border-border-strong hover:border-brand-500",
          "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-0",
          "disabled:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-60",
          error && "border-danger focus-visible:outline-danger",
          className,
        )}
        {...props}
      />
      {helperText && !error && (
        <p id={helperId} className="text-text-muted text-xs leading-relaxed">
          {helperText}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-danger text-xs leading-relaxed font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
