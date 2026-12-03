import type { CallOutcome } from "@/components/features/calls/call-schemas";
import type { CandidateStage } from "@/lib/theme/theme";
import type { Enums } from "@/types/database.types";

export interface CandidateCallLogItem {
  id: string;
  outcome: CallOutcome;
  note: string | null;
  calledAt: string;
  nextFollowupAt: string | null;
  recruiterName: string | null;
}

export interface CandidateEventItem {
  id: string;
  eventType: string;
  fromStage: CandidateStage | null;
  toStage: CandidateStage | null;
  occurredAt: string;
  recordedAt: string;
  paperRef: string | null;
  note: string | null;
  actorName: string | null;
}

export interface CandidateInterviewItem {
  id: string;
  scheduledAt: string;
  interviewerType: Enums<"interviewer_type">;
  managerName: string | null;
  attended: boolean | null;
  decision: Enums<"interview_decision">;
  decisionAt: string | null;
}

export interface CandidateEmploymentItem {
  contractSignedAt: string | null;
  trainingStatus: Enums<"training_status">;
  trainingAt: string | null;
  workStartedAt: string | null;
  retentionDueAt: string | null;
  retentionStatus: Enums<"retention_status">;
  leftAt: string | null;
}

export interface CandidateDetailData {
  id: string;
  fullName: string | null;
  stage: CandidateStage;
  stageChangedAt: string;
  createdAt: string;
  requestId: string;
  department: string;
  jobTitleAr: string;
  jobTitleEn: string;
  familyNameAr: string;
  familyNameEn: string;
  decisionTrack: Enums<"decision_track">;
  volumeType: Enums<"volume_type">;
  sourceNameAr: string;
  sourceNameEn: string;
  ownerId: string;
  ownerName: string | null;
  /** Strictly null for viewer role. */
  phoneE164: string | null;
  /** Strictly null for viewer role. */
  phoneDisplay: string | null;
  callLogs: CandidateCallLogItem[];
  events: CandidateEventItem[];
  interviews: CandidateInterviewItem[];
  employment: CandidateEmploymentItem | null;
}

export type CandidateTimelineEntry =
  | {
      kind: "call";
      id: string;
      timestamp: string;
      call: CandidateCallLogItem;
    }
  | {
      kind: "event";
      id: string;
      timestamp: string;
      event: CandidateEventItem;
    };

/**
 * Merges call logs and append-only candidate events into a single reverse-chronological
 * timeline (newest first).
 */
export function buildCandidateTimeline(
  callLogs: readonly CandidateCallLogItem[],
  events: readonly CandidateEventItem[],
): CandidateTimelineEntry[] {
  const entries: CandidateTimelineEntry[] = [
    ...callLogs.map((call) => ({
      kind: "call" as const,
      id: `call-${call.id}`,
      timestamp: call.calledAt,
      call,
    })),
    ...events.map((event) => ({
      kind: "event" as const,
      id: `event-${event.id}`,
      timestamp: event.occurredAt,
      event,
    })),
  ];

  return entries.sort((a, b) => {
    const timeDiff = new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    if (timeDiff !== 0) {
      return timeDiff;
    }
    if (a.kind === "event" && b.kind === "call") {
      return -1;
    }
    if (a.kind === "call" && b.kind === "event") {
      return 1;
    }
    return 0;
  });
}
