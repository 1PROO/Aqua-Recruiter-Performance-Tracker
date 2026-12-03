import { parsePhoneNumberFromString } from "libphonenumber-js";

export type NormalizePhoneResult =
  { valid: true; e164: string; national: string } | { valid: false; error: "empty" | "invalid" };

const DIRECTIONAL_MARKS_RE = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;
const ALLOWED_PHONE_CHARS_RE = /^\+?[\d\s().-]+$/;

/**
 * Converts Arabic-Indic (٠-٩) and Eastern Arabic (۰-۹) digits to Western ASCII 0-9
 * and strips bidirectional formatting characters.
 */
export function normalizePhoneDigits(input: string): string {
  return input
    .replace(DIRECTIONAL_MARKS_RE, "")
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0));
}

/**
 * Normalizes a raw phone input using Egypt ("EG") as the default region.
 * Never logs the phone value.
 */
export function normalizeEgyptPhone(raw: string): NormalizePhoneResult {
  const normalizedInput = normalizePhoneDigits(raw).trim();

  if (normalizedInput.length === 0) {
    return { valid: false, error: "empty" };
  }

  if (!ALLOWED_PHONE_CHARS_RE.test(normalizedInput)) {
    return { valid: false, error: "invalid" };
  }

  const parsed = parsePhoneNumberFromString(normalizedInput, "EG");
  if (!parsed || !parsed.isValid()) {
    return { valid: false, error: "invalid" };
  }

  return {
    valid: true,
    e164: parsed.number,
    national: parsed.formatNational(),
  };
}

/** Builds a `tel:` URI for an E.164 phone number. */
export function buildTelHref(e164: string): string {
  const clean = normalizePhoneDigits(e164).replace(/[^\d+]/g, "");
  return `tel:${clean}`;
}

/** Builds a `https://wa.me/<digits>` link for an E.164 phone number. */
export function buildWhatsAppHref(e164: string): string {
  const digits = normalizePhoneDigits(e164).replace(/\D/g, "");
  return `https://wa.me/${digits}`;
}

/**
 * Masks an E.164 phone number for safe UI/log display without exposing the full number.
 */
export function maskPhone(e164: string): string {
  const clean = e164.trim();
  if (!clean) {
    return "";
  }
  if (clean.length <= 4) {
    return "*".repeat(clean.length);
  }
  if (clean.length <= 7) {
    return `${clean.slice(0, 2)}${"*".repeat(clean.length - 4)}${clean.slice(-2)}`;
  }
  return `${clean.slice(0, 4)}${"*".repeat(clean.length - 6)}${clean.slice(-2)}`;
}
