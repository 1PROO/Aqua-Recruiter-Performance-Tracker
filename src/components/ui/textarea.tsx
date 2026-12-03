"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Label } from "./label";

export interface TextareaProps extends React.ComponentProps<"textarea"> {
  /** Visible label associated with the textarea. */
  label?: string;
  /** Optional helper text linked via aria-describedby. */
  helperText?: string;
  /** Validation error message linked via aria-describedby and role="alert". */
  error?: string;
  /** Optional className for the outer field wrapper. */
  containerClassName?: string;
}

/** Multi-line textarea primitive with accessible label, helper text, and error linkage. */
export function Textarea({
  className,
  containerClassName,
  id,
  label,
  helperText,
  error,
  required,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...props
}: TextareaProps) {
  const generatedId = React.useId();
  const textareaId = id ?? generatedId;
  const helperId = `${textareaId}-helper`;
  const errorId = `${textareaId}-error`;

  const describedBy =
    [ariaDescribedBy, error ? errorId : undefined, helperText ? helperId : undefined]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", containerClassName)}>
      {label && (
        <Label htmlFor={textareaId} required={required}>
          {label}
        </Label>
      )}
      <textarea
        id={textareaId}
        required={required}
        aria-invalid={ariaInvalid ?? (error ? true : undefined)}
        aria-describedby={describedBy}
        data-slot="textarea"
        className={cn(
          "bg-surface text-text shadow-card min-h-24 w-full min-w-0 rounded-md border px-3 py-2.5 text-sm leading-relaxed",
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
