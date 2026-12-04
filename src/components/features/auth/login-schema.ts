import { z } from "zod";

export const LOCKOUT_MAX_FAILURES = 5;
export const LOCKOUT_WINDOW_MINUTES = 15;
export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 72;

/** Converts Arabic-Indic and Eastern Arabic numerals to ASCII 0-9 while keeping letters and symbols intact. */
export function normalizePinDigits(raw: string): string {
  return raw
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0));
}

export const loginSchema = z.object({
  username: z.string().trim().min(1, "usernameRequired"),
  pin: z
    .string()
    .transform((val) => normalizePinDigits(val).trim())
    .pipe(
      z
        .string()
        .min(PASSWORD_MIN_LENGTH, "pinInvalid")
        .max(PASSWORD_MAX_LENGTH, "pinInvalid"),
    ),
});

export type LoginInput = z.infer<typeof loginSchema>;

/** Returns true when failed attempts in the current window reach the lockout threshold. */
export function isLockoutExceeded(failedCount: number | null | undefined): boolean {
  return (failedCount ?? 0) >= LOCKOUT_MAX_FAILURES;
}

/** Returns the ISO timestamp marking the start of the 15-minute lockout window. */
export function getLockoutWindowStartIso(nowMs: number = Date.now()): string {
  return new Date(nowMs - LOCKOUT_WINDOW_MINUTES * 60 * 1000).toISOString();
}
