"use client";

import * as React from "react";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Label } from "./label";

const ARABIC_INDIC_START = 0x0660;
const EASTERN_ARABIC_START = 0x06f0;

/** Convert Arabic-Indic (٠-٩) and Eastern Arabic (۰-۹) digits to Western ASCII 0-9. */
export function normalizeArabicDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - ARABIC_INDIC_START))
    .replace(/[\u06f0-\u06f9]/g, (ch) => String(ch.charCodeAt(0) - EASTERN_ARABIC_START));
}

/** Normalize an Egyptian phone string to E.164 when valid using libphonenumber-js. */
export function normalizeEgyptianPhoneInput(raw: string): {
  raw: string;
  e164: string | null;
  isValid: boolean;
} {
  const ascii = normalizeArabicDigits(raw).trim();
  if (!ascii) {
    return { raw: ascii, e164: null, isValid: false };
  }

  const candidate = ascii.startsWith("00") ? `+${ascii.slice(2)}` : ascii;
  const parsed = parsePhoneNumberFromString(candidate, "EG");

  if (parsed && parsed.isValid()) {
    return { raw: ascii, e164: parsed.number, isValid: true };
  }

  return { raw: ascii, e164: null, isValid: false };
}

export interface PhoneInputProps extends Omit<
  React.ComponentProps<"input">,
  "type" | "value" | "defaultValue" | "onChange"
> {
  /** Controlled value. */
  value?: string;
  /** Uncontrolled initial value. */
  defaultValue?: string;
  /** Called with normalized ASCII digits on input and E.164 on valid blur. */
  onChange?: (value: string) => void;
  /** Called on blur with parsed Egyptian E.164 result. */
  onNormalizedChange?: (result: { raw: string; e164: string | null; isValid: boolean }) => void;
  /** Visible field label. */
  label?: string;
  /** Helper text; pass empty string to hide default Egypt hint. */
  helperText?: string;
  /** Validation error message. */
  error?: string;
  /** Optional className for outer wrapper. */
  containerClassName?: string;
}

/**
 * Egyptian mobile phone input (+20 badge) that converts Arabic-Indic digits
 * and normalizes valid numbers to E.164 on blur.
 */
export function PhoneInput({
  className,
  containerClassName,
  id,
  value,
  defaultValue = "",
  onChange,
  onNormalizedChange,
  onBlur,
  label,
  helperText,
  error,
  required,
  disabled,
  placeholder = "01012345678",
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...props
}: PhoneInputProps) {
  const t = useTranslations("ui");
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;

  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = React.useState(() =>
    normalizeArabicDigits(defaultValue),
  );
  const currentValue = isControlled ? normalizeArabicDigits(value) : internalValue;

  const resolvedHelper = helperText === undefined ? t("phoneHint") : helperText;
  const describedBy =
    [ariaDescribedBy, error ? errorId : undefined, resolvedHelper ? helperId : undefined]
      .filter(Boolean)
      .join(" ") || undefined;

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const ascii = normalizeArabicDigits(event.target.value);
    if (!isControlled) {
      setInternalValue(ascii);
    }
    onChange?.(ascii);
  }

  function handleBlur(event: React.FocusEvent<HTMLInputElement>) {
    const result = normalizeEgyptianPhoneInput(event.target.value);
    if (result.e164) {
      if (!isControlled) {
        setInternalValue(result.e164);
      }
      if (result.e164 !== currentValue) {
        onChange?.(result.e164);
      }
    } else if (!isControlled && result.raw !== currentValue) {
      setInternalValue(result.raw);
    }
    onNormalizedChange?.(result);
    onBlur?.(event);
  }

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", containerClassName)}>
      {label && (
        <Label htmlFor={inputId} required={required}>
          {label}
        </Label>
      )}
      <div
        dir="ltr"
        className={cn(
          "bg-surface shadow-card flex min-h-11 w-full min-w-0 items-stretch rounded-md border transition-colors duration-150",
          "border-border-strong focus-within:border-brand-600 focus-within:outline-brand-600 focus-within:outline-2 focus-within:outline-offset-0",
          "hover:border-brand-500",
          disabled && "bg-surface-subtle cursor-not-allowed opacity-60",
          error && "border-danger focus-within:border-danger focus-within:outline-danger",
        )}
      >
        <span
          className="border-border bg-surface-subtle text-text-muted inline-flex shrink-0 items-center gap-1.5 rounded-s-md border-e px-3 text-sm font-medium tabular-nums select-none"
          aria-label={t("phoneCountryLabel")}
        >
          <Phone className="text-brand-600 h-3.5 w-3.5" aria-hidden="true" />
          <span>{t("phoneCountryCode")}</span>
        </span>
        <input
          id={inputId}
          type="tel"
          dir="ltr"
          inputMode="tel"
          autoComplete="tel"
          required={required}
          disabled={disabled}
          value={currentValue}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder={placeholder}
          aria-invalid={ariaInvalid ?? (error ? true : undefined)}
          aria-describedby={describedBy}
          data-slot="phone-input"
          className={cn(
            "text-text min-h-11 w-full min-w-0 rounded-e-md bg-transparent px-3 py-2 text-start text-sm tabular-nums",
            "placeholder:text-text-muted focus:outline-none disabled:cursor-not-allowed",
            className,
          )}
          {...props}
        />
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
