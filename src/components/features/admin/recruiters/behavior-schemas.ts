import { z } from "zod";
import { APP_TIMEZONE, getCairoMonthStart, type DateInput, type DateLocale } from "@/lib/dates";
import type { Tables } from "@/types/database.types";

export const BEHAVIOR_SCORE_MIN = 0;
export const BEHAVIOR_SCORE_MAX = 100;
export const BEHAVIOR_NOTE_MAX_LENGTH = 500;
export const RECENT_MONTHS_COUNT = 12;

export const MONTH_KEY_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;
export const MONTH_DB_DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-01$/;

export type RecruiterBehaviorProfile = Pick<
  Tables<"profiles">,
  "id" | "username" | "display_name" | "avatar_url"
>;

export type BehaviorRatingRecord = Pick<
  Tables<"behavior_ratings">,
  "id" | "recruiter_id" | "month" | "score" | "note" | "rated_by" | "created_at"
>;

export interface BehaviorSummaryStats {
  activeRecruiters: number;
  ratedCount: number;
  pendingCount: number;
  averageScore: number | null;
}

/** Converts Arabic-Indic (٠-٩) and Eastern Arabic (۰-۹) digits to Western ASCII 0-9. */
export function normalizeBehaviorDigits(raw: string): string {
  return raw
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0));
}

/**
 * Returns the `YYYY-MM` key for the `Africa/Cairo` calendar month containing `input`,
 * anchored through `getCairoMonthStart()`.
 */
export function getCairoMonthKey(input: DateInput = new Date()): string {
  const monthStart = getCairoMonthStart(input);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(monthStart);

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;

  if (!year || !month) {
    throw new Error("Could not resolve Africa/Cairo month key");
  }

  return `${year}-${month}`;
}

/** Converts a validated `YYYY-MM` key into a Postgres first-of-month `YYYY-MM-01` string. */
export function monthKeyToDbDate(monthKey: string): string {
  if (!MONTH_KEY_REGEX.test(monthKey)) {
    throw new Error(`Invalid month key: ${monthKey}`);
  }
  return `${monthKey}-01`;
}

/**
 * Resolves a `?month=` query param (`YYYY-MM` or `YYYY-MM-01`) into `{ monthKey, monthDate }`,
 * falling back to the current `Africa/Cairo` month when missing or invalid.
 */
export function resolveMonthParam(
  rawParam?: string | string[] | null,
  now: Date = new Date(),
): { monthKey: string; monthDate: string } {
  const candidateRaw = Array.isArray(rawParam) ? rawParam[0] : rawParam;
  if (typeof candidateRaw === "string") {
    const normalized = normalizeBehaviorDigits(candidateRaw).trim();
    if (MONTH_KEY_REGEX.test(normalized)) {
      return { monthKey: normalized, monthDate: `${normalized}-01` };
    }
    if (MONTH_DB_DATE_REGEX.test(normalized)) {
      const monthKey = normalized.slice(0, 7);
      return { monthKey, monthDate: normalized };
    }
  }

  const currentMonthKey = getCairoMonthKey(now);
  return { monthKey: currentMonthKey, monthDate: `${currentMonthKey}-01` };
}

/** Shifts a `YYYY-MM` key by `deltaMonths` using exact calendar month arithmetic. */
export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  if (!MONTH_KEY_REGEX.test(monthKey)) {
    throw new Error(`Invalid month key: ${monthKey}`);
  }
  const [yearStr, monthStr] = monthKey.split("-");
  const totalMonths = Number(yearStr) * 12 + (Number(monthStr) - 1) + deltaMonths;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = ((totalMonths % 12) + 12) % 12;
  return `${String(nextYear).padStart(4, "0")}-${String(nextMonth + 1).padStart(2, "0")}`;
}

/**
 * Returns recent `Africa/Cairo` month keys descending (`YYYY-MM`), ensuring `ensureMonthKey`
 * is present if provided and valid.
 */
export function getRecentCairoMonths(
  count: number = RECENT_MONTHS_COUNT,
  referenceDate: Date = new Date(),
  ensureMonthKey?: string,
): string[] {
  const currentKey = getCairoMonthKey(referenceDate);
  const keys = new Set<string>();

  for (let offset = 0; offset < count; offset += 1) {
    keys.add(shiftMonthKey(currentKey, -offset));
  }

  if (ensureMonthKey && MONTH_KEY_REGEX.test(ensureMonthKey)) {
    keys.add(ensureMonthKey);
  }

  return Array.from(keys).sort((a, b) => b.localeCompare(a));
}

/**
 * Formats a `YYYY-MM` key in `Africa/Cairo` using Western ASCII digits (`0-9`).
 */
export function formatCairoMonthLabel(monthKey: string, locale: DateLocale = "ar"): string {
  if (!MONTH_KEY_REGEX.test(monthKey)) {
    return monthKey;
  }
  const [yearStr, monthStr] = monthKey.split("-");
  // Anchor on mid-month UTC noon so Africa/Cairo timezone never crosses month boundaries.
  const anchor = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1, 15, 12, 0, 0));
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "ar-EG-u-nu-latn", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "long",
  }).format(anchor);
}

/** Maps a 0-100 behavior score to the design system's 5-step accessible badge variant. */
export function getBehaviorScoreBadgeVariant(
  score: number,
): "success" | "accent" | "neutral" | "warning" | "danger" {
  if (score >= 85) return "success";
  if (score >= 70) return "accent";
  if (score >= 55) return "neutral";
  if (score >= 40) return "warning";
  return "danger";
}

/** Computes summary counts and average score across active recruiters for the selected month. */
export function computeBehaviorSummary(
  recruiters: readonly RecruiterBehaviorProfile[],
  ratingsByRecruiterId: ReadonlyMap<string, BehaviorRatingRecord>,
): BehaviorSummaryStats {
  const activeRecruiters = recruiters.length;
  let ratedCount = 0;
  let totalScore = 0;

  for (const recruiter of recruiters) {
    const rating = ratingsByRecruiterId.get(recruiter.id);
    if (rating) {
      ratedCount += 1;
      totalScore += rating.score;
    }
  }

  return {
    activeRecruiters,
    ratedCount,
    pendingCount: Math.max(0, activeRecruiters - ratedCount),
    averageScore: ratedCount > 0 ? Math.round(totalScore / ratedCount) : null,
  };
}

export const upsertBehaviorRatingSchema = z.object({
  recruiterId: z.string().uuid("recruiterIdInvalid"),
  month: z
    .string()
    .trim()
    .transform((val) => {
      const normalized = normalizeBehaviorDigits(val);
      return MONTH_KEY_REGEX.test(normalized) ? `${normalized}-01` : normalized;
    })
    .pipe(z.string().regex(MONTH_DB_DATE_REGEX, "monthInvalid")),
  score: z.union([z.string(), z.number()]).transform((val, ctx) => {
    if (typeof val === "number") {
      if (!Number.isInteger(val) || val < BEHAVIOR_SCORE_MIN || val > BEHAVIOR_SCORE_MAX) {
        ctx.addIssue({ code: "custom", message: "scoreInvalid" });
        return z.NEVER;
      }
      return val;
    }

    const normalized = normalizeBehaviorDigits(val).trim();
    if (!/^\d+$/.test(normalized)) {
      ctx.addIssue({ code: "custom", message: "scoreInvalid" });
      return z.NEVER;
    }

    const numeric = Number(normalized);
    if (!Number.isInteger(numeric) || numeric < BEHAVIOR_SCORE_MIN || numeric > BEHAVIOR_SCORE_MAX) {
      ctx.addIssue({ code: "custom", message: "scoreInvalid" });
      return z.NEVER;
    }

    return numeric;
  }),
  note: z
    .string()
    .optional()
    .nullable()
    .transform((val) => {
      if (val == null) {
        return null;
      }
      const trimmed = val.trim();
      return trimmed.length > 0 ? trimmed : null;
    })
    .refine((val) => val === null || val.length <= BEHAVIOR_NOTE_MAX_LENGTH, {
      message: "noteTooLong",
    }),
});

export type UpsertBehaviorRatingInput = z.input<typeof upsertBehaviorRatingSchema>;
export type ParsedUpsertBehaviorRatingInput = z.output<typeof upsertBehaviorRatingSchema>;
