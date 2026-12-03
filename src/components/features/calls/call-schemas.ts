import { addDays, setHours, setMilliseconds, setMinutes, setSeconds } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { z } from "zod";
import { APP_TIMEZONE } from "@/lib/dates";
import type { CandidateStage } from "@/lib/theme/theme";
import type { Enums } from "@/types/database.types";

export const CALL_OUTCOMES = [
  "answered_interested",
  "answered_not_interested",
  "no_answer",
  "wrong_number",
  "call_back_later",
  "busy",
] as const satisfies readonly Enums<"call_outcome">[];

export type CallOutcome = (typeof CALL_OUTCOMES)[number];

export const RECRUITER_QUICK_STAGES = [
  "contacted",
  "interested",
  "not_interested",
  "unreachable",
  "wrong_number",
] as const satisfies readonly CandidateStage[];

export type RecruiterQuickStage = (typeof RECRUITER_QUICK_STAGES)[number];

export const CALL_NOTE_MAX_LENGTH = 500;
export const CANDIDATE_NAME_MAX_LENGTH = 120;

export type FollowupPreset = "today" | "tomorrow" | "in_3_days" | "none" | "custom";

export const logCallSchema = z.object({
  candidateId: z.string().trim().uuid("invalidCandidate"),
  outcome: z.enum(CALL_OUTCOMES),
  note: z
    .string()
    .trim()
    .max(CALL_NOTE_MAX_LENGTH, "noteTooLong")
    .nullish()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  nextFollowupAt: z
    .string()
    .trim()
    .datetime({ offset: true })
    .nullish()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export type LogCallInput = z.input<typeof logCallSchema>;

export const recruiterTransitionSchema = z.object({
  candidateId: z.string().trim().uuid("invalidCandidate"),
  toStage: z.enum(RECRUITER_QUICK_STAGES),
  note: z
    .string()
    .trim()
    .max(CALL_NOTE_MAX_LENGTH, "noteTooLong")
    .nullish()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export type RecruiterTransitionInput = z.input<typeof recruiterTransitionSchema>;

export const updateCandidateNameSchema = z.object({
  candidateId: z.string().trim().uuid("invalidCandidate"),
  fullName: z
    .string()
    .trim()
    .max(CANDIDATE_NAME_MAX_LENGTH, "fullNameTooLong")
    .nullish()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export type UpdateCandidateNameInput = z.input<typeof updateCandidateNameSchema>;

const POSITIVE_PIPELINE_ORDER: readonly CandidateStage[] = [
  "new",
  "contacted",
  "interested",
  "interview_scheduled",
  "interview_attended",
  "sent_to_manager",
  "accepted",
  "contract_signed",
  "training_attended",
  "working",
  "retained_30d",
];

/**
 * Determines the automatic pipeline stage transition after logging a call, or
 * returns `null` when no stage transition should occur.
 */
export function resolveAutoTransitionStage(
  outcome: CallOutcome,
  currentStage: CandidateStage,
): CandidateStage | null {
  switch (outcome) {
    case "answered_interested": {
      const currentIdx = POSITIVE_PIPELINE_ORDER.indexOf(currentStage);
      const interestedIdx = POSITIVE_PIPELINE_ORDER.indexOf("interested");
      if (currentIdx !== -1 && currentIdx >= interestedIdx) {
        return null;
      }
      return "interested";
    }
    case "answered_not_interested":
      return currentStage === "not_interested" ? null : "not_interested";
    case "wrong_number":
      return currentStage === "wrong_number" ? null : "wrong_number";
    case "no_answer":
    case "call_back_later":
    case "busy":
      return currentStage === "new" ? "contacted" : null;
  }
}

/**
 * Computes a UTC ISO timestamp anchored to 12:00 PM in `Africa/Cairo` for
 * quick-pick follow-up dates (`today`, `tomorrow`, `in_3_days`).
 */
export function getCairoFollowupPresetIso(
  preset: Exclude<FollowupPreset, "none" | "custom">,
  now: Date = new Date(),
): string {
  const offsetDays = preset === "today" ? 0 : preset === "tomorrow" ? 1 : 3;
  const cairoNow = toZonedTime(now, APP_TIMEZONE);
  const targetDay = addDays(cairoNow, offsetDays);
  const noonCairo = setMilliseconds(setSeconds(setMinutes(setHours(targetDay, 12), 0), 0), 0);
  return fromZonedTime(noonCairo, APP_TIMEZONE).toISOString();
}

/**
 * Converts a `YYYY-MM-DD` date input string into a UTC ISO timestamp anchored
 * to 12:00 PM in `Africa/Cairo`, or `null` if invalid.
 */
export function cairoDateInputToIso(dateInput: string): string | null {
  const trimmed = dateInput.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return null;
  }
  const utcDate = fromZonedTime(`${trimmed} 12:00:00`, APP_TIMEZONE);
  if (Number.isNaN(utcDate.getTime())) {
    return null;
  }
  return utcDate.toISOString();
}

/**
 * Returns today's `YYYY-MM-DD` calendar date string in `Africa/Cairo`.
 */
export function getCairoTodayInputValue(now: Date = new Date()): string {
  const zoned = toZonedTime(now, APP_TIMEZONE);
  const year = String(zoned.getFullYear());
  const month = String(zoned.getMonth() + 1).padStart(2, "0");
  const day = String(zoned.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
