import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { z } from "zod";
import { APP_TIMEZONE, toCairoStartOfDayUtc } from "@/lib/dates";
import type { CandidateStage } from "@/lib/theme/theme";
import type { Enums } from "@/types/database.types";

export const PENDING_QUEUE_TABS = [
  "awaiting_manager",
  "awaiting_contract",
  "awaiting_training",
  "awaiting_work_start",
  "retention_due",
] as const;

export type PendingQueueTab = (typeof PENDING_QUEUE_TABS)[number];

export const ADMIN_PENDING_TARGET_STAGES = [
  "accepted",
  "rejected",
  "contract_signed",
  "training_attended",
  "working",
  "retained_30d",
  "left_before_30d",
  "did_not_start",
] as const satisfies readonly CandidateStage[];

export type AdminPendingTargetStage = (typeof ADMIN_PENDING_TARGET_STAGES)[number];

export const PENDING_ACTION_KEYS = [
  "manager_accepted",
  "manager_rejected",
  "contract_signed",
  "did_not_start",
  "training_attended",
  "training_not_attended",
  "work_started",
  "retained_30d",
  "left_before_30d",
] as const;

export type PendingActionKey = (typeof PENDING_ACTION_KEYS)[number];

export interface PendingActionDefinition {
  key: PendingActionKey;
  toStage: AdminPendingTargetStage;
  trainingNotAttended: boolean;
  tone: "positive" | "negative";
}

export const PENDING_ACTION_DEFINITIONS: Record<PendingActionKey, PendingActionDefinition> = {
  manager_accepted: {
    key: "manager_accepted",
    toStage: "accepted",
    trainingNotAttended: false,
    tone: "positive",
  },
  manager_rejected: {
    key: "manager_rejected",
    toStage: "rejected",
    trainingNotAttended: false,
    tone: "negative",
  },
  contract_signed: {
    key: "contract_signed",
    toStage: "contract_signed",
    trainingNotAttended: false,
    tone: "positive",
  },
  did_not_start: {
    key: "did_not_start",
    toStage: "did_not_start",
    trainingNotAttended: false,
    tone: "negative",
  },
  training_attended: {
    key: "training_attended",
    toStage: "training_attended",
    trainingNotAttended: false,
    tone: "positive",
  },
  training_not_attended: {
    key: "training_not_attended",
    toStage: "did_not_start",
    trainingNotAttended: true,
    tone: "negative",
  },
  work_started: {
    key: "work_started",
    toStage: "working",
    trainingNotAttended: false,
    tone: "positive",
  },
  retained_30d: {
    key: "retained_30d",
    toStage: "retained_30d",
    trainingNotAttended: false,
    tone: "positive",
  },
  left_before_30d: {
    key: "left_before_30d",
    toStage: "left_before_30d",
    trainingNotAttended: false,
    tone: "negative",
  },
};

export interface PendingEmploymentInfo {
  contractSignedAt: string | null;
  trainingStatus: Enums<"training_status">;
  trainingAt: string | null;
  workStartedAt: string | null;
  retentionDueAt: string | null;
  retentionStatus: Enums<"retention_status">;
}

export interface PendingQueueItem {
  id: string;
  fullName: string | null;
  stage: CandidateStage;
  stageChangedAt: string;
  createdAt: string;
  requestId: string;
  jobTitleAr: string;
  jobTitleEn: string;
  department: string;
  ownerId: string;
  ownerName: string | null;
  waitingDays: number;
  employment: PendingEmploymentInfo | null;
}

export type GroupedPendingQueue = Record<PendingQueueTab, PendingQueueItem[]>;

export interface RawPendingCandidateRow {
  id: string;
  full_name: string | null;
  stage: CandidateStage;
  stage_changed_at: string;
  created_at: string;
  request_id: string;
  owner_id: string;
  jobTitleAr: string;
  jobTitleEn: string;
  department: string;
  ownerName: string | null;
}

export interface RawPendingEmploymentRow {
  candidate_id: string;
  contract_signed_at: string | null;
  training_status: Enums<"training_status">;
  training_at: string | null;
  work_started_at: string | null;
  retention_due_at: string | null;
  retention_status: Enums<"retention_status">;
}

export const PAPER_REF_MAX_LENGTH = 100;
export const PENDING_NOTE_MAX_LENGTH = 1000;
export const BULK_CONFIRM_MAX_COUNT = 50;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Validates a strict `YYYY-MM-DD` calendar date string. */
export function isValidIsoCalendarDate(value: string): boolean {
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

/** Returns today's `YYYY-MM-DD` date string in `Africa/Cairo`. */
export function getTodayCairoDateString(now: Date = new Date()): string {
  const zoned = toZonedTime(now, APP_TIMEZONE);
  const year = String(zoned.getFullYear());
  const month = String(zoned.getMonth() + 1).padStart(2, "0");
  const day = String(zoned.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Converts a Cairo calendar date (`YYYY-MM-DD`) to an unambiguous UTC ISO
 * timestamp at 12:00:00 Cairo time so DST transitions never shift the day.
 */
export function cairoDateToOccurredAtIso(dateStr: string): string {
  if (!isValidIsoCalendarDate(dateStr)) {
    throw new Error("Invalid calendar date");
  }
  return fromZonedTime(`${dateStr}T12:00:00`, APP_TIMEZONE).toISOString();
}

/**
 * Computes whole elapsed calendar days in `Africa/Cairo` between `fromIso` and `now`.
 * Returns `0` for same-day or future timestamps.
 */
export function computeCairoDaysElapsed(
  fromIso: string | null | undefined,
  now: Date = new Date(),
): number {
  if (!fromIso) {
    return 0;
  }
  const parsed = new Date(fromIso);
  if (Number.isNaN(parsed.getTime())) {
    return 0;
  }
  const todayStart = toCairoStartOfDayUtc(now).getTime();
  const refStart = toCairoStartOfDayUtc(parsed).getTime();
  const diffDays = Math.round((todayStart - refStart) / MS_PER_DAY);
  return Math.max(0, diffDays);
}

function normalizeOptionalTrimmedText(value: string | null | undefined): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

const optionalOccurredAtSchema = z
  .string()
  .nullable()
  .optional()
  .transform((value) => normalizeOptionalTrimmedText(value))
  .refine((value) => value === undefined || isValidIsoCalendarDate(value), "occurredAtInvalid")
  .transform((value) => (value === undefined ? undefined : cairoDateToOccurredAtIso(value)));

const optionalPaperRefSchema = z
  .string()
  .nullable()
  .optional()
  .transform((value) => normalizeOptionalTrimmedText(value))
  .refine((value) => value === undefined || value.length <= PAPER_REF_MAX_LENGTH, "paperRefTooLong");

const optionalNoteSchema = z
  .string()
  .nullable()
  .optional()
  .transform((value) => normalizeOptionalTrimmedText(value))
  .refine((value) => value === undefined || value.length <= PENDING_NOTE_MAX_LENGTH, "noteTooLong");

const basePendingConfirmationObject = {
  toStage: z.enum(ADMIN_PENDING_TARGET_STAGES, { message: "toStageInvalid" }),
  occurredAt: optionalOccurredAtSchema,
  paperRef: optionalPaperRefSchema,
  note: optionalNoteSchema,
  trainingNotAttended: z.boolean().optional().default(false),
};

export const confirmPendingSchema = z
  .object({
    candidateId: z.string().uuid("candidateIdInvalid"),
    ...basePendingConfirmationObject,
  })
  .superRefine((data, ctx) => {
    if (data.trainingNotAttended && data.toStage !== "did_not_start") {
      ctx.addIssue({
        code: "custom",
        path: ["toStage"],
        message: "toStageInvalid",
      });
    }
  });

export type ConfirmPendingInput = z.input<typeof confirmPendingSchema>;
export type ConfirmPendingParsed = z.output<typeof confirmPendingSchema>;

export const bulkConfirmPendingSchema = z
  .object({
    candidateIds: z
      .array(z.string().uuid("candidateIdInvalid"), { message: "candidateIdsInvalid" })
      .min(1, "candidateIdsInvalid")
      .max(BULK_CONFIRM_MAX_COUNT, "candidateIdsInvalid")
      .transform((ids) => Array.from(new Set(ids))),
    ...basePendingConfirmationObject,
  })
  .superRefine((data, ctx) => {
    if (data.trainingNotAttended && data.toStage !== "did_not_start") {
      ctx.addIssue({
        code: "custom",
        path: ["toStage"],
        message: "toStageInvalid",
      });
    }
  });

export type BulkConfirmPendingInput = z.input<typeof bulkConfirmPendingSchema>;
export type BulkConfirmPendingParsed = z.output<typeof bulkConfirmPendingSchema>;

/**
 * Checks whether transitioning a candidate from `fromStage` to `toStage`
 * (with optional `trainingNotAttended` metadata) is valid inside the Pending Queue.
 */
export function isTransitionCompatible(
  fromStage: CandidateStage,
  toStage: AdminPendingTargetStage,
  trainingNotAttended = false,
): boolean {
  if (trainingNotAttended) {
    return fromStage === "contract_signed" && toStage === "did_not_start";
  }

  switch (toStage) {
    case "accepted":
    case "rejected":
      return fromStage === "sent_to_manager";
    case "contract_signed":
      return fromStage === "accepted";
    case "training_attended":
      return fromStage === "contract_signed";
    case "working":
      return fromStage === "contract_signed" || fromStage === "training_attended";
    case "did_not_start":
      return (
        fromStage === "accepted" ||
        fromStage === "contract_signed" ||
        fromStage === "training_attended"
      );
    case "retained_30d":
    case "left_before_30d":
      return fromStage === "working";
  }
}

/** Returns the downstream pending queue tab for a candidate stage, or `null` if it leaves the queue. */
export function getPendingTabForStage(stage: CandidateStage): PendingQueueTab | null {
  switch (stage) {
    case "sent_to_manager":
      return "awaiting_manager";
    case "accepted":
      return "awaiting_contract";
    case "contract_signed":
      return "awaiting_training";
    case "training_attended":
      return "awaiting_work_start";
    default:
      return null;
  }
}

/** Returns ordered item confirmation actions for a queue tab and candidate stage. */
export function getActionsForItem(
  tab: PendingQueueTab,
  stage: CandidateStage,
): PendingActionDefinition[] {
  switch (tab) {
    case "awaiting_manager":
      return stage === "sent_to_manager"
        ? [PENDING_ACTION_DEFINITIONS.manager_accepted, PENDING_ACTION_DEFINITIONS.manager_rejected]
        : [];
    case "awaiting_contract":
      return stage === "accepted"
        ? [PENDING_ACTION_DEFINITIONS.contract_signed, PENDING_ACTION_DEFINITIONS.did_not_start]
        : [];
    case "awaiting_training":
      return stage === "contract_signed"
        ? [
            PENDING_ACTION_DEFINITIONS.training_attended,
            PENDING_ACTION_DEFINITIONS.training_not_attended,
            PENDING_ACTION_DEFINITIONS.work_started,
          ]
        : [];
    case "awaiting_work_start":
      return stage === "training_attended"
        ? [PENDING_ACTION_DEFINITIONS.work_started, PENDING_ACTION_DEFINITIONS.did_not_start]
        : [];
    case "retention_due":
      return stage === "working"
        ? [PENDING_ACTION_DEFINITIONS.retained_30d, PENDING_ACTION_DEFINITIONS.left_before_30d]
        : [];
  }
}

/**
 * Computes the intersection of allowed actions across all currently selected
 * items in the active tab, guaranteeing bulk confirmations only offer compatible actions.
 */
export function getCompatibleBulkActions(
  tab: PendingQueueTab,
  selectedItems: ReadonlyArray<Pick<PendingQueueItem, "stage">>,
): PendingActionDefinition[] {
  if (selectedItems.length === 0) {
    return [];
  }

  const firstItem = selectedItems[0];
  if (!firstItem) {
    return [];
  }

  let common = getActionsForItem(tab, firstItem.stage);
  for (let i = 1; i < selectedItems.length; i += 1) {
    const item = selectedItems[i];
    if (!item) {
      continue;
    }
    const itemKeys = new Set(getActionsForItem(tab, item.stage).map((action) => action.key));
    common = common.filter((action) => itemKeys.has(action.key));
  }

  return common;
}

/** Groups raw safe candidate rows + employments into the 5 Admin Pending Queue buckets. */
export function groupPendingCandidates(
  rows: ReadonlyArray<RawPendingCandidateRow>,
  employmentsByCandidateId: ReadonlyMap<string, RawPendingEmploymentRow>,
  now: Date = new Date(),
): GroupedPendingQueue {
  const grouped: GroupedPendingQueue = {
    awaiting_manager: [],
    awaiting_contract: [],
    awaiting_training: [],
    awaiting_work_start: [],
    retention_due: [],
  };

  const nowMs = now.getTime();

  for (const row of rows) {
    const empRow = employmentsByCandidateId.get(row.id);
    const employment: PendingEmploymentInfo | null = empRow
      ? {
          contractSignedAt: empRow.contract_signed_at,
          trainingStatus: empRow.training_status,
          trainingAt: empRow.training_at,
          workStartedAt: empRow.work_started_at,
          retentionDueAt: empRow.retention_due_at,
          retentionStatus: empRow.retention_status,
        }
      : null;

    if (row.stage === "sent_to_manager") {
      grouped.awaiting_manager.push({
        id: row.id,
        fullName: row.full_name,
        stage: row.stage,
        stageChangedAt: row.stage_changed_at,
        createdAt: row.created_at,
        requestId: row.request_id,
        jobTitleAr: row.jobTitleAr,
        jobTitleEn: row.jobTitleEn,
        department: row.department,
        ownerId: row.owner_id,
        ownerName: row.ownerName,
        waitingDays: computeCairoDaysElapsed(row.stage_changed_at, now),
        employment,
      });
    } else if (row.stage === "accepted") {
      grouped.awaiting_contract.push({
        id: row.id,
        fullName: row.full_name,
        stage: row.stage,
        stageChangedAt: row.stage_changed_at,
        createdAt: row.created_at,
        requestId: row.request_id,
        jobTitleAr: row.jobTitleAr,
        jobTitleEn: row.jobTitleEn,
        department: row.department,
        ownerId: row.owner_id,
        ownerName: row.ownerName,
        waitingDays: computeCairoDaysElapsed(row.stage_changed_at, now),
        employment,
      });
    } else if (row.stage === "contract_signed") {
      const refIso = employment?.contractSignedAt ?? row.stage_changed_at;

      grouped.awaiting_training.push({
        id: row.id,
        fullName: row.full_name,
        stage: row.stage,
        stageChangedAt: row.stage_changed_at,
        createdAt: row.created_at,
        requestId: row.request_id,
        jobTitleAr: row.jobTitleAr,
        jobTitleEn: row.jobTitleEn,
        department: row.department,
        ownerId: row.owner_id,
        ownerName: row.ownerName,
        waitingDays: computeCairoDaysElapsed(refIso, now),
        employment,
      });
    } else if (row.stage === "training_attended") {
      const refIso = employment?.trainingAt ?? row.stage_changed_at;

      grouped.awaiting_work_start.push({
        id: row.id,
        fullName: row.full_name,
        stage: row.stage,
        stageChangedAt: row.stage_changed_at,
        createdAt: row.created_at,
        requestId: row.request_id,
        jobTitleAr: row.jobTitleAr,
        jobTitleEn: row.jobTitleEn,
        department: row.department,
        ownerId: row.owner_id,
        ownerName: row.ownerName,
        waitingDays: computeCairoDaysElapsed(refIso, now),
        employment,
      });
    } else if (row.stage === "working" && employment && employment.retentionStatus === "pending") {
      const dueMs = employment.retentionDueAt ? new Date(employment.retentionDueAt).getTime() : NaN;
      if (!Number.isNaN(dueMs) && dueMs <= nowMs) {
        grouped.retention_due.push({
          id: row.id,
          fullName: row.full_name,
          stage: row.stage,
          stageChangedAt: row.stage_changed_at,
          createdAt: row.created_at,
          requestId: row.request_id,
          jobTitleAr: row.jobTitleAr,
          jobTitleEn: row.jobTitleEn,
          department: row.department,
          ownerId: row.owner_id,
          ownerName: row.ownerName,
          waitingDays: computeCairoDaysElapsed(employment.retentionDueAt, now),
          employment,
        });
      }
    }
  }

  // Sort oldest / most overdue first so nothing rots silently
  for (const tab of PENDING_QUEUE_TABS) {
    grouped[tab].sort((a, b) => b.waitingDays - a.waitingDays);
  }

  return grouped;
}
