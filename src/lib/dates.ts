import { addDays, startOfDay, startOfMonth, startOfWeek } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";

export const APP_TIMEZONE = process.env.APP_TIMEZONE || "Africa/Cairo";
export const WEEK_STARTS_ON = 6 as const;

export type DateLocale = "ar" | "en";
export type DateInput = Date | string | number;

function toValidDate(input: DateInput): Date {
  const date = input instanceof Date ? new Date(input.getTime()) : new Date(input);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid date input");
  }
  return date;
}

function resolveIntlLocale(locale: DateLocale): string {
  return locale === "en" ? "en-US" : "ar-EG-u-nu-latn";
}

/**
 * Formats a date in `Africa/Cairo` using Western ASCII digits (0-9).
 */
export function formatCairoDate(input: DateInput, locale: DateLocale = "ar"): string {
  const date = toValidDate(input);
  return new Intl.DateTimeFormat(resolveIntlLocale(locale), {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

/**
 * Formats a date and time in `Africa/Cairo` using Western ASCII digits (0-9).
 */
export function formatCairoDateTime(input: DateInput, locale: DateLocale = "ar"): string {
  const date = toValidDate(input);
  return new Intl.DateTimeFormat(resolveIntlLocale(locale), {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/**
 * Returns the UTC Date corresponding to 00:00:00 in `Africa/Cairo` for the given instant's Cairo day.
 */
export function toCairoStartOfDayUtc(input: DateInput = new Date()): Date {
  const date = toValidDate(input);
  const zoned = toZonedTime(date, APP_TIMEZONE);
  return fromZonedTime(startOfDay(zoned), APP_TIMEZONE);
}

/**
 * Returns the UTC Date for the start of the Cairo business week (Saturday 00:00:00 Cairo time).
 */
export function getCairoWeekStart(input: DateInput = new Date()): Date {
  const date = toValidDate(input);
  const zoned = toZonedTime(date, APP_TIMEZONE);
  const weekStartZoned = startOfWeek(zoned, { weekStartsOn: WEEK_STARTS_ON });
  return fromZonedTime(weekStartZoned, APP_TIMEZONE);
}

/**
 * Returns the UTC Date for the first day of the Cairo calendar month (00:00:00 Cairo time).
 */
export function getCairoMonthStart(input: DateInput = new Date()): Date {
  const date = toValidDate(input);
  const zoned = toZonedTime(date, APP_TIMEZONE);
  const monthStartZoned = startOfMonth(zoned);
  return fromZonedTime(monthStartZoned, APP_TIMEZONE);
}

/**
 * Computes the 30-day retention due timestamp by adding `retentionDays` calendar days
 * in `Africa/Cairo` so DST transitions preserve the Cairo time-of-day.
 */
export function computeRetentionDueAt(workStartedAt: DateInput, retentionDays = 30): Date {
  const date = toValidDate(workStartedAt);
  const zoned = toZonedTime(date, APP_TIMEZONE);
  const dueZoned = addDays(zoned, retentionDays);
  return fromZonedTime(dueZoned, APP_TIMEZONE);
}
