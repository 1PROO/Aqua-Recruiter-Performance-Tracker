export const APP_TIMEZONE = process.env.APP_TIMEZONE || "Africa/Cairo";
export const WEEK_STARTS_ON = 6 as const;

export type DateLocale = "ar" | "en";
export type DateInput = Date | string | number;

interface CairoDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

const cairoPartsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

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

function getCairoParts(date: Date): CairoDateTimeParts {
  const parts = cairoPartsFormatter.formatToParts(date);
  let year = 0;
  let month = 0;
  let day = 0;
  let hour = 0;
  let minute = 0;
  let second = 0;

  for (const part of parts) {
    const num = Number(part.value);
    switch (part.type) {
      case "year":
        year = num;
        break;
      case "month":
        month = num;
        break;
      case "day":
        day = num;
        break;
      case "hour":
        hour = num === 24 ? 0 : num;
        break;
      case "minute":
        minute = num;
        break;
      case "second":
        second = num;
        break;
      default:
        break;
    }
  }

  return { year, month, day, hour, minute, second };
}

function getCairoOffsetMs(utcMs: number): number {
  const wholeSecondDate = new Date(utcMs);
  wholeSecondDate.setUTCMilliseconds(0);
  const wholeSecondMs = wholeSecondDate.getTime();
  const parts = getCairoParts(wholeSecondDate);
  const cairoAsUtcMs = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
    0,
  );
  return cairoAsUtcMs - wholeSecondMs;
}

/**
 * Converts a Cairo wall-clock timestamp to a UTC Date deterministically without
 * relying on the Node/OS process timezone (`TZ`).
 */
function cairoWallTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  ms = 0,
): Date {
  const guessUtcMs = Date.UTC(year, month - 1, day, hour, minute, second, ms);
  const offsetAtGuess = getCairoOffsetMs(guessUtcMs);
  const candidateMs = guessUtcMs - offsetAtGuess;
  const offsetAtCandidate = getCairoOffsetMs(candidateMs);

  if (offsetAtCandidate === offsetAtGuess) {
    return new Date(candidateMs);
  }

  return new Date(guessUtcMs - offsetAtCandidate);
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
  const { year, month, day } = getCairoParts(date);
  return cairoWallTimeToUtc(year, month, day, 0, 0, 0, 0);
}

/**
 * Returns the UTC Date for the start of the Cairo business week (Saturday 00:00:00 Cairo time).
 */
export function getCairoWeekStart(input: DateInput = new Date()): Date {
  const date = toValidDate(input);
  const { year, month, day } = getCairoParts(date);
  const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const daysSinceWeekStart = (dayOfWeek - WEEK_STARTS_ON + 7) % 7;
  const weekStartDate = new Date(Date.UTC(year, month - 1, day - daysSinceWeekStart));

  return cairoWallTimeToUtc(
    weekStartDate.getUTCFullYear(),
    weekStartDate.getUTCMonth() + 1,
    weekStartDate.getUTCDate(),
    0,
    0,
    0,
    0,
  );
}

/**
 * Returns the UTC Date for the first day of the Cairo calendar month (00:00:00 Cairo time).
 */
export function getCairoMonthStart(input: DateInput = new Date()): Date {
  const date = toValidDate(input);
  const { year, month } = getCairoParts(date);
  return cairoWallTimeToUtc(year, month, 1, 0, 0, 0, 0);
}

/**
 * Computes the 30-day retention due timestamp by adding `retentionDays` calendar days
 * in `Africa/Cairo` so DST transitions preserve the Cairo time-of-day.
 */
export function computeRetentionDueAt(workStartedAt: DateInput, retentionDays = 30): Date {
  const date = toValidDate(workStartedAt);
  const parts = getCairoParts(date);
  const targetCalendarDate = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + retentionDays));

  return cairoWallTimeToUtc(
    targetCalendarDate.getUTCFullYear(),
    targetCalendarDate.getUTCMonth() + 1,
    targetCalendarDate.getUTCDate(),
    parts.hour,
    parts.minute,
    parts.second,
    date.getUTCMilliseconds(),
  );
}
