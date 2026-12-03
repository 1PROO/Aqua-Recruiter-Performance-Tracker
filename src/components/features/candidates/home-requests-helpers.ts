import { addDays } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { APP_TIMEZONE, toCairoStartOfDayUtc } from "@/lib/dates";
import { maskPhone, normalizeEgyptPhone } from "@/lib/phone";
import type { CandidateStage } from "@/lib/theme/theme";
import type { Enums } from "@/types/database.types";

export const REQUEST_PRIORITIES_DESC = [
  "urgent",
  "high",
  "normal",
  "low",
] as const satisfies readonly Enums<"request_priority">[];

const REQUEST_PRIORITY_ORDER: Record<Enums<"request_priority">, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3,
};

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

const INTERVIEW_EVENT_STAGES: ReadonlySet<CandidateStage> = new Set<CandidateStage>([
  "interview_scheduled",
  "interview_attended",
]);

const CONVERSION_EVENT_STAGES: ReadonlySet<CandidateStage> = new Set<CandidateStage>([
  "accepted",
  "contract_signed",
  "training_attended",
  "working",
  "retained_30d",
]);

export interface OpenRequestJob {
  id: string;
  titleAr: string;
  titleEn: string;
  decisionTrack: Enums<"decision_track">;
  volumeType: Enums<"volume_type">;
  level: Enums<"job_level">;
  familyNameAr: string;
  familyNameEn: string;
}

export interface OpenRequestItem {
  id: string;
  department: string;
  headcount: number;
  priority: Enums<"request_priority">;
  targetDate: string | null;
  status: Enums<"request_status">;
  notes: string | null;
  createdAt: string;
  closedAt: string | null;
  job: OpenRequestJob | null;
  hiredCount: number;
  activePipelineCount: number;
}

export interface RequestCandidateItem {
  id: string;
  fullName: string | null;
  stage: CandidateStage;
  stageChangedAt: string;
  createdAt: string;
  sourceNameAr: string;
  sourceNameEn: string;
  ownerName: string | null;
  /** Formatted national or masked phone for authorized roles; strictly null for viewer. */
  phoneDisplay: string | null;
}

export interface OpenRequestsFilterState {
  query: string;
  priority: "all" | Enums<"request_priority">;
  showClosed: boolean;
}

export interface RecruiterHomeKpis {
  registeredCount: number;
  callsCount: number;
  interviewsCount: number;
  conversionsCount: number;
}

export interface RawFollowupRow {
  id: string;
  candidateId: string;
  fullName: string | null;
  stage: CandidateStage;
  jobTitleAr: string;
  jobTitleEn: string;
  department: string;
  calledAt: string;
  nextFollowupAt: string;
  outcome: Enums<"call_outcome">;
  note: string | null;
  /** E.164 phone number for authorized roles; strictly null when unpermitted. */
  phoneE164: string | null;
}

export interface DueFollowupItem extends RawFollowupRow {
  isOverdue: boolean;
  phoneDisplay: string | null;
}

/** Unwraps a Supabase relation field that may be typed as a single object or 1-item array. */
export function unwrapSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

/** Formats an E.164 phone number for authorized callers; returns null when disallowed. */
export function formatAuthorizedPhoneDisplay(
  phoneE164: string | null | undefined,
  allowPhone: boolean,
): string | null {
  if (!allowPhone || !phoneE164) {
    return null;
  }
  const normalized = normalizeEgyptPhone(phoneE164);
  return normalized.valid ? normalized.national : maskPhone(phoneE164);
}

/** Aggregates hired and active-pipeline candidate counts keyed by request_id. */
export function aggregateRequestCounts(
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

/** Computes bounded headcount fulfillment percentage and completion flag. */
export function computeRequestProgress(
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
    return { hired: safeHired, headcount: 0, percent: 0, isComplete: false };
  }

  const percent = Math.min(100, Math.max(0, Math.round((safeHired / safeHeadcount) * 100)));
  return {
    hired: safeHired,
    headcount: safeHeadcount,
    percent,
    isComplete: safeHired >= safeHeadcount,
  };
}

/** Sorts hiring requests by priority (`urgent` > `high` > `normal` > `low`), then newest first. */
export function sortRequestsByPriorityAndDate(
  requests: readonly OpenRequestItem[],
): OpenRequestItem[] {
  return [...requests].sort((a, b) => {
    const priorityDiff = REQUEST_PRIORITY_ORDER[a.priority] - REQUEST_PRIORITY_ORDER[b.priority];
    if (priorityDiff !== 0) {
      return priorityDiff;
    }
    const timeA = Date.parse(a.createdAt);
    const timeB = Date.parse(b.createdAt);
    if (Number.isNaN(timeA) || Number.isNaN(timeB)) {
      return b.createdAt.localeCompare(a.createdAt);
    }
    return timeB - timeA;
  });
}

/** Filters hiring requests by status toggle, priority, and free-text query, preserving sort order. */
export function filterHiringRequests(
  requests: readonly OpenRequestItem[],
  filters: OpenRequestsFilterState,
): OpenRequestItem[] {
  const normalizedQuery = filters.query.trim().toLowerCase();

  const filtered = requests.filter((req) => {
    if (!filters.showClosed && req.status !== "open") {
      return false;
    }

    if (filters.priority !== "all" && req.priority !== filters.priority) {
      return false;
    }

    if (normalizedQuery.length > 0) {
      const haystacks = [
        req.department,
        req.notes ?? "",
        req.job?.titleAr ?? "",
        req.job?.titleEn ?? "",
        req.job?.familyNameAr ?? "",
        req.job?.familyNameEn ?? "",
      ];
      const matches = haystacks.some((value) => value.toLowerCase().includes(normalizedQuery));
      if (!matches) {
        return false;
      }
    }

    return true;
  });

  return sortRequestsByPriorityAndDate(filtered);
}

/**
 * Counts distinct candidates who reached interview stages or conversion stages
 * from monthly `candidate_events` rows.
 */
export function computeMonthlyInterviewAndConversionCounts(
  events: ReadonlyArray<{ candidate_id: string; to_stage: CandidateStage | null }>,
): { interviewsCount: number; conversionsCount: number } {
  const interviewCandidates = new Set<string>();
  const conversionCandidates = new Set<string>();

  for (const ev of events) {
    if (!ev.to_stage) {
      continue;
    }
    if (INTERVIEW_EVENT_STAGES.has(ev.to_stage)) {
      interviewCandidates.add(ev.candidate_id);
    }
    if (CONVERSION_EVENT_STAGES.has(ev.to_stage)) {
      conversionCandidates.add(ev.candidate_id);
    }
  }

  return {
    interviewsCount: interviewCandidates.size,
    conversionsCount: conversionCandidates.size,
  };
}

/** Returns UTC Date bounds `[todayStartUtc, tomorrowStartUtc)` for `Africa/Cairo`. */
export function computeCairoDayBounds(now: Date = new Date()): {
  todayStartUtc: Date;
  tomorrowStartUtc: Date;
} {
  const todayStartUtc = toCairoStartOfDayUtc(now);
  const tomorrowStartUtc = fromZonedTime(
    addDays(toZonedTime(todayStartUtc, APP_TIMEZONE), 1),
    APP_TIMEZONE,
  );
  return { todayStartUtc, tomorrowStartUtc };
}

/**
 * Deduplicates follow-up rows per candidate keeping the latest call/follow-up,
 * classifies overdue vs today relative to `todayStartUtc`, and sorts overdue
 * items first followed by ascending follow-up timestamp.
 */
export function deduplicateAndSortFollowups(
  rows: readonly RawFollowupRow[],
  todayStartUtc: Date,
  allowPhones: boolean,
): DueFollowupItem[] {
  const latestByCandidate = new Map<string, RawFollowupRow>();

  for (const row of rows) {
    const existing = latestByCandidate.get(row.candidateId);
    if (!existing) {
      latestByCandidate.set(row.candidateId, row);
      continue;
    }

    const rowCalledMs = Date.parse(row.calledAt);
    const existingCalledMs = Date.parse(existing.calledAt);
    if (rowCalledMs > existingCalledMs) {
      latestByCandidate.set(row.candidateId, row);
    } else if (rowCalledMs === existingCalledMs) {
      const rowFollowMs = Date.parse(row.nextFollowupAt);
      const existingFollowMs = Date.parse(existing.nextFollowupAt);
      if (rowFollowMs > existingFollowMs) {
        latestByCandidate.set(row.candidateId, row);
      }
    }
  }

  const todayStartMs = todayStartUtc.getTime();
  const items: DueFollowupItem[] = [];

  for (const row of latestByCandidate.values()) {
    const followupMs = Date.parse(row.nextFollowupAt);
    const isOverdue = !Number.isNaN(followupMs) && followupMs < todayStartMs;
    const safePhone = allowPhones ? row.phoneE164 : null;

    items.push({
      ...row,
      phoneE164: safePhone,
      phoneDisplay: formatAuthorizedPhoneDisplay(safePhone, allowPhones),
      isOverdue,
    });
  }

  return items.sort((a, b) => {
    if (a.isOverdue !== b.isOverdue) {
      return a.isOverdue ? -1 : 1;
    }
    const timeA = Date.parse(a.nextFollowupAt);
    const timeB = Date.parse(b.nextFollowupAt);
    if (Number.isNaN(timeA) || Number.isNaN(timeB)) {
      return a.nextFollowupAt.localeCompare(b.nextFollowupAt);
    }
    return timeA - timeB;
  });
}
