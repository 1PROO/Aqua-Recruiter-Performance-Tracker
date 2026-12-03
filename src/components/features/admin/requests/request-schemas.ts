import { z } from "zod";
import type { Enums } from "@/types/database.types";

export const REQUEST_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export const REQUEST_STATUSES = ["open", "closed", "cancelled"] as const;

export type RequestPriority = (typeof REQUEST_PRIORITIES)[number];
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export type CandidateStage = Enums<"candidate_stage">;

export const HIRED_CANDIDATE_STAGES: ReadonlySet<CandidateStage> = new Set<CandidateStage>([
  "contract_signed",
  "training_attended",
  "working",
  "retained_30d",
]);

export const ACTIVE_PIPELINE_CANDIDATE_STAGES: ReadonlySet<CandidateStage> =
  new Set<CandidateStage>([
    "new",
    "contacted",
    "interested",
    "interview_scheduled",
    "interview_attended",
    "sent_to_manager",
    "accepted",
  ]);

export interface AdminRequestJobOption {
  id: string;
  title_ar: string;
  title_en: string;
  decision_track: Enums<"decision_track">;
  volume_type: Enums<"volume_type">;
  level: Enums<"job_level">;
  is_active: boolean;
  job_families: {
    id: string;
    name_ar: string;
    name_en: string;
  } | null;
}

export interface AdminHiringRequestItem {
  id: string;
  job_id: string;
  department: string;
  headcount: number;
  priority: RequestPriority;
  target_date: string | null;
  status: RequestStatus;
  notes: string | null;
  created_by: string;
  closed_at: string | null;
  created_at: string;
  job: Omit<AdminRequestJobOption, "is_active"> | null;
  hiredCount: number;
  activePipelineCount: number;
}

/** Converts Arabic-Indic (٠-٩) and Eastern Arabic (۰-۹) digits to Western ASCII 0-9. */
export function normalizeAsciiDigits(raw: string): string {
  return raw
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0));
}

function normalizeOptionalDateInput(value: string | null | undefined): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeOptionalNotes(value: string | null | undefined): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function isValidIsoCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export const createHiringRequestSchema = z.object({
  jobId: z.string().uuid("jobIdInvalid"),
  department: z.string().trim().min(2, "departmentInvalid").max(100, "departmentInvalid"),
  headcount: z
    .number({ message: "headcountInvalid" })
    .int("headcountInvalid")
    .min(1, "headcountInvalid")
    .max(500, "headcountInvalid"),
  priority: z.enum(REQUEST_PRIORITIES, { message: "priorityInvalid" }),
  targetDate: z
    .string()
    .nullable()
    .optional()
    .transform((value) => normalizeOptionalDateInput(value))
    .refine((value) => value === null || isValidIsoCalendarDate(value), "targetDateInvalid"),
  notes: z
    .string()
    .nullable()
    .optional()
    .transform((value) => normalizeOptionalNotes(value))
    .refine((value) => value === null || value.length <= 1000, "notesInvalid"),
});

export type CreateHiringRequestInput = z.input<typeof createHiringRequestSchema>;

export const updateHiringRequestSchema = createHiringRequestSchema.extend({
  requestId: z.string().uuid("requestIdInvalid"),
});

export type UpdateHiringRequestInput = z.input<typeof updateHiringRequestSchema>;

export const changeHiringRequestStatusSchema = z.object({
  requestId: z.string().uuid("requestIdInvalid"),
  status: z.enum(REQUEST_STATUSES, { message: "statusInvalid" }),
});

export type ChangeHiringRequestStatusInput = z.infer<typeof changeHiringRequestStatusSchema>;

/** Computes bounded headcount fulfillment percentage and completion state. */
export function computeHeadcountProgress(
  hiredCount: number,
  headcount: number,
): {
  hired: number;
  headcount: number;
  percent: number;
  isComplete: boolean;
} {
  const safeHired = Number.isFinite(hiredCount) && hiredCount > 0 ? Math.floor(hiredCount) : 0;
  const safeHeadcount = Number.isFinite(headcount) && headcount > 0 ? Math.floor(headcount) : 0;

  if (safeHeadcount === 0) {
    return {
      hired: safeHired,
      headcount: 0,
      percent: 0,
      isComplete: false,
    };
  }

  const percent = Math.min(100, Math.max(0, Math.round((safeHired / safeHeadcount) * 100)));
  return {
    hired: safeHired,
    headcount: safeHeadcount,
    percent,
    isComplete: safeHired >= safeHeadcount,
  };
}

/** Aggregates hired and active-pipeline candidate counts per hiring request ID. */
export function aggregateRequestCandidateCounts(
  rows: ReadonlyArray<{ request_id: string; stage: CandidateStage }>,
): Record<string, { hiredCount: number; activePipelineCount: number }> {
  const counts: Record<string, { hiredCount: number; activePipelineCount: number }> = {};

  for (const row of rows) {
    let bucket = counts[row.request_id];
    if (!bucket) {
      bucket = { hiredCount: 0, activePipelineCount: 0 };
      counts[row.request_id] = bucket;
    }

    if (HIRED_CANDIDATE_STAGES.has(row.stage)) {
      bucket.hiredCount += 1;
    } else if (ACTIVE_PIPELINE_CANDIDATE_STAGES.has(row.stage)) {
      bucket.activePipelineCount += 1;
    }
  }

  return counts;
}
