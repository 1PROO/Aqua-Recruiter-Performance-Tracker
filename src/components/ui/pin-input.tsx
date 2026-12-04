"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Label } from "./label";
import { normalizeArabicDigits } from "./phone-input";

export interface PinInputProps extends Omit<
  React.ComponentProps<"input">,
  "type" | "value" | "defaultValue" | "onChange"
> {
  /** Controlled PIN or password string. */
  value?: string;
  /** Uncontrolled initial PIN or password string. */
  defaultValue?: string;
  /** Called with sanitized PIN/password string. */
  onChange?: (value: string) => void;
  /** Visible field label. */
  label?: string;
  /** Optional helper text; pass empty string to hide default hint. */
  helperText?: string;
  /** Validation error message. */
  error?: string;
  /** Numeric PIN length (defaults to 6 when allowAlphanumeric is false). */
  length?: number;
  /** Allow letters and symbols alongside digits (password mode). */
  allowAlphanumeric?: boolean;
  /** Maximum character length (defaults to `length` when numeric, or `72` when alphanumeric). */
  maxLength?: number;
  /** Optional className for outer wrapper. */
  containerClassName?: string;
}

const DEFAULT_ALPHANUMERIC_MAX_LENGTH = 72;

function sanitizePin(raw: string, maxLength: number, allowAlphanumeric: boolean): string {
  const normalized = normalizeArabicDigits(raw);
  if (allowAlphanumeric) {
    return normalized.slice(0, maxLength);
  }
  return normalized.replace(/\D/g, "").slice(0, maxLength);
}

/**
 * Numeric PIN (or optional alphanumeric password) input with password-manager support,
 * paste sanitization, and accessible visibility toggle.
 */
export function PinInput({
  className,
  containerClassName,
  id,
  value,
  defaultValue = "",
  onChange,
  onPaste,
  label,
  helperText,
  error,
  length = 6,
  allowAlphanumeric = false,
  maxLength,
  required,
  disabled,
  autoComplete = "current-password",
  placeholder = "••••••",
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...props
}: PinInputProps) {
  const t = useTranslations("ui");
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;
  const resolvedMaxLength =
    maxLength ?? (allowAlphanumeric ? DEFAULT_ALPHANUMERIC_MAX_LENGTH : length);

  const [revealed, setRevealed] = React.useState(false);
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = React.useState(() =>
    sanitizePin(defaultValue, resolvedMaxLength, allowAlphanumeric),
  );
  const currentValue = isControlled
    ? sanitizePin(value, resolvedMaxLength, allowAlphanumeric)
    : internalValue;

  const resolvedHelper = helperText === undefined ? t("pinHint") : helperText;
  const describedBy =
    [ariaDescribedBy, error ? errorId : undefined, resolvedHelper ? helperId : undefined]
      .filter(Boolean)
      .join(" ") || undefined;

  function commitValue(nextRaw: string) {
    const next = sanitizePin(nextRaw, resolvedMaxLength, allowAlphanumeric);
    if (!isControlled) {
      setInternalValue(next);
    }
    onChange?.(next);
  }

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    commitValue(event.target.value);
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text");
    if (pasted) {
      event.preventDefault();
      commitValue(pasted);
    }
    onPaste?.(event);
  }

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", containerClassName)}>
      {label && (
        <Label htmlFor={inputId} required={required}>
          {label}
        </Label>
      )}
      <div
        className={cn(
          "bg-surface shadow-card flex min-h-11 w-full min-w-0 items-center rounded-md border transition-colors duration-150",
          "border-border-strong focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-600/20",
          "hover:border-brand-500",
          disabled && "bg-surface-subtle cursor-not-allowed opacity-60",
          error && "border-danger focus-within:border-danger focus-within:ring-danger/20",
        )}
      >
        <input
          id={inputId}
          type={revealed ? "text" : "password"}
          dir="ltr"
          inputMode={allowAlphanumeric ? "text" : "numeric"}
          pattern={allowAlphanumeric ? undefined : "[0-9]*"}
          maxLength={resolvedMaxLength}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          value={currentValue}
          onChange={handleChange}
          onPaste={handlePaste}
          placeholder={placeholder}
          aria-invalid={ariaInvalid ?? (error ? true : undefined)}
          aria-describedby={describedBy}
          data-slot="pin-input"
          className={cn(
            "text-text min-h-11 w-full min-w-0 rounded-s-md bg-transparent px-3 py-2 text-start text-base tabular-nums",
            !allowAlphanumeric && "tracking-[0.2em]",
            "placeholder:text-text-muted placeholder:tracking-normal focus-visible:outline-none disabled:cursor-not-allowed",
            className,
          )}
          {...props}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => setRevealed((prev) => !prev)}
          aria-label={revealed ? t("hidePin") : t("showPin")}
          aria-pressed={revealed}
          className="text-text-muted hover:bg-surface-subtle hover:text-text inline-flex h-11 min-h-11 w-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-e-md transition-colors duration-150 disabled:pointer-events-none"
        >
          {revealed ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
      {resolvedHelper && !error && (
        <p id={helperId} className="text-text-muted text-xs leading-relaxed">
          {resolvedHelper}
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
