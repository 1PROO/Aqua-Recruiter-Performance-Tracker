import { addDays, setHours, setMilliseconds, setMinutes, setSeconds } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { z } from "zod";
import { APP_TIMEZONE } from "@/lib/dates";
import type { CandidateStage } from "@/lib/theme/theme";
import type { Enums } from "@/types/database.types";

export const MANAGER_NAME_MAX_LENGTH = 100;
export const INTERVIEW_NOTE_MAX_LENGTH = 500;

export const scheduleInterviewSchema = z.object({
  candidateId: z.string().trim().uuid("invalidCandidate"),
  scheduledAt: z.string().trim().datetime({ offset: true, message: "invalidScheduleDate" }),
  managerName: z
    .string()
    .trim()
    .max(MANAGER_NAME_MAX_LENGTH, "managerNameTooLong")
    .nullish()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  note: z
    .string()
    .trim()
    .max(INTERVIEW_NOTE_MAX_LENGTH, "noteTooLong")
    .nullish()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export type ScheduleInterviewInput = z.input<typeof scheduleInterviewSchema>;

export const recordInterviewAttendanceSchema = z.object({
  candidateId: z.string().trim().uuid("invalidCandidate"),
  interviewId: z.string().trim().uuid("invalidInterview"),
  attended: z.boolean(),
  note: z
    .string()
    .trim()
    .max(INTERVIEW_NOTE_MAX_LENGTH, "noteTooLong")
    .nullish()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export type RecordInterviewAttendanceInput = z.input<typeof recordInterviewAttendanceSchema>;

export const recordRecruiterDecisionSchema = z.object({
  candidateId: z.string().trim().uuid("invalidCandidate"),
  decision: z.enum(["accepted", "rejected"]),
  note: z
    .string()
    .trim()
    .max(INTERVIEW_NOTE_MAX_LENGTH, "noteTooLong")
    .nullish()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export type RecordRecruiterDecisionInput = z.input<typeof recordRecruiterDecisionSchema>;

export const sendToManagerSchema = z.object({
  candidateId: z.string().trim().uuid("invalidCandidate"),
  note: z
    .string()
    .trim()
    .max(INTERVIEW_NOTE_MAX_LENGTH, "noteTooLong")
    .nullish()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export type SendToManagerInput = z.input<typeof sendToManagerSchema>;

const NON_SCHEDULABLE_STAGES: readonly CandidateStage[] = [
  "accepted",
  "contract_signed",
  "training_attended",
  "working",
  "retained_30d",
  "not_interested",
  "unreachable",
  "wrong_number",
  "no_show",
  "rejected",
  "did_not_start",
  "left_before_30d",
];

const SEND_TO_MANAGER_ELIGIBLE_STAGES: readonly CandidateStage[] = [
  "new",
  "contacted",
  "interested",
  "interview_scheduled",
  "interview_attended",
];

export function canScheduleInterview(stage: CandidateStage): boolean {
  return !NON_SCHEDULABLE_STAGES.includes(stage);
}

export function canRecordAttendance(
  stage: CandidateStage,
  decisionTrack: Enums<"decision_track">,
  isAdminUser: boolean,
): boolean {
  return stage === "interview_scheduled" && (decisionTrack === "recruiter" || isAdminUser);
}

export function canRecordRecruiterDecision(
  stage: CandidateStage,
  decisionTrack: Enums<"decision_track">,
  isAdminUser: boolean,
): boolean {
  return stage === "interview_attended" && (decisionTrack === "recruiter" || isAdminUser);
}

export function canSendToManager(
  stage: CandidateStage,
  decisionTrack: Enums<"decision_track">,
): boolean {
  return decisionTrack === "manager" && SEND_TO_MANAGER_ELIGIBLE_STAGES.includes(stage);
}

/**
 * Returns a default `YYYY-MM-DDTHH:mm` value anchored to tomorrow 11:00 AM in
 * `Africa/Cairo` for `<input type="datetime-local">`.
 */
export function getDefaultCairoDateTimeLocal(now: Date = new Date()): string {
  const cairoNow = toZonedTime(now, APP_TIMEZONE);
  const tomorrow = addDays(cairoNow, 1);
  const elevenAm = setMilliseconds(setSeconds(setMinutes(setHours(tomorrow, 11), 0), 0), 0);
  const year = String(elevenAm.getFullYear());
  const month = String(elevenAm.getMonth() + 1).padStart(2, "0");
  const day = String(elevenAm.getDate()).padStart(2, "0");
  const hours = String(elevenAm.getHours()).padStart(2, "0");
  const minutes = String(elevenAm.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/**
 * Converts a `YYYY-MM-DDTHH:mm` datetime-local input value interpreted in
 * `Africa/Cairo` into a UTC ISO string, or `null` if invalid.
 */
export function cairoDateTimeLocalToIso(value: string): string | null {
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return null;
  }
  const normalized = `${trimmed.replace("T", " ")}:00`;
  const utcDate = fromZonedTime(normalized, APP_TIMEZONE);
  if (Number.isNaN(utcDate.getTime())) {
    return null;
  }
  return utcDate.toISOString();
}
