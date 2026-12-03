import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { CandidateDetail } from "@/components/features/candidates/candidate-detail";
import type {
  CandidateCallLogItem,
  CandidateDetailData,
  CandidateEmploymentItem,
  CandidateEventItem,
  CandidateInterviewItem,
} from "@/components/features/candidates/candidate-detail-types";
import { InterviewPanel } from "@/components/features/candidates/interview-panel";
import { canMutate, canViewPhoneNumbers, isAdmin, isValidRole } from "@/lib/permissions";
import { maskPhone, normalizeEgyptPhone } from "@/lib/phone";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";
import type { CandidateStage } from "@/lib/theme/theme";
import type { Enums } from "@/types/database.types";

export const dynamic = "force-dynamic";

const uuidSchema = z.string().uuid();

type JobFamilyJoin = { name_ar: string; name_en: string } | null;
type JobJoin = {
  title_ar: string;
  title_en: string;
  decision_track: Enums<"decision_track">;
  volume_type: Enums<"volume_type">;
  job_families: JobFamilyJoin | JobFamilyJoin[];
} | null;
type SourceJoin = { name_ar: string; name_en: string } | null;
type RequestJoin = { department: string } | null;
type ProfileJoin = { display_name: string } | null;

interface CandidateDetailRow {
  id: string;
  full_name: string | null;
  stage: CandidateStage;
  stage_changed_at: string;
  created_at: string;
  request_id: string;
  owner_id: string;
  phone_e164?: string | null;
  jobs: JobJoin | JobJoin[];
  sources: SourceJoin | SourceJoin[];
  hiring_requests: RequestJoin | RequestJoin[];
  profiles: ProfileJoin | ProfileJoin[];
}

interface CallLogJoinRow {
  id: string;
  outcome: Enums<"call_outcome">;
  note: string | null;
  called_at: string;
  next_followup_at: string | null;
  profiles: ProfileJoin | ProfileJoin[];
}

interface EventJoinRow {
  id: string;
  event_type: string;
  from_stage: CandidateStage | null;
  to_stage: CandidateStage | null;
  occurred_at: string;
  recorded_at: string;
  paper_ref: string | null;
  note: string | null;
  profiles: ProfileJoin | ProfileJoin[];
}

function unwrapSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function formatAuthorizedPhone(phoneE164: string | null | undefined): string | null {
  if (!phoneE164) {
    return null;
  }
  const normalized = normalizeEgyptPhone(phoneE164);
  return normalized.valid ? normalized.national : maskPhone(phoneE164);
}

export default async function CandidateDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    notFound();
  }

  if (!isSupabaseConfigured()) {
    redirect("/login");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !profile.is_active || !isValidRole(profile.role)) {
    redirect("/login");
  }

  const allowPhones = canViewPhoneNumbers(profile.role);
  const allowMutate = canMutate(profile.role);
  const showOwner = isAdmin(profile.role) || !allowPhones;

  let candidateRow: CandidateDetailRow | null = null;

  if (!allowPhones) {
    const { data } = await supabase
      .from("v_candidates_safe")
      .select(
        "id, full_name, stage, stage_changed_at, created_at, request_id, owner_id, jobs(title_ar, title_en, decision_track, volume_type, job_families(name_ar, name_en)), sources(name_ar, name_en), hiring_requests(department), profiles!candidates_owner_id_fkey(display_name)",
      )
      .eq("id", id)
      .maybeSingle();
    candidateRow = (data as unknown as CandidateDetailRow | null) ?? null;
  } else {
    const { data } = await supabase
      .from("candidates")
      .select(
        "id, full_name, phone_e164, stage, stage_changed_at, created_at, request_id, owner_id, jobs(title_ar, title_en, decision_track, volume_type, job_families(name_ar, name_en)), sources(name_ar, name_en), hiring_requests(department), profiles!candidates_owner_id_fkey(display_name)",
      )
      .eq("id", id)
      .maybeSingle();
    candidateRow = (data as unknown as CandidateDetailRow | null) ?? null;
  }

  if (!candidateRow) {
    notFound();
  }

  const [callLogsResult, eventsResult, interviewsResult, employmentResult] = await Promise.all([
    allowPhones
      ? supabase
          .from("call_logs")
          .select(
            "id, outcome, note, called_at, next_followup_at, profiles!call_logs_recruiter_id_fkey(display_name)",
          )
          .eq("candidate_id", candidateRow.id)
          .order("called_at", { ascending: false })
          .limit(100)
      : Promise.resolve({ data: [] as CallLogJoinRow[] }),
    supabase
      .from("candidate_events")
      .select(
        "id, event_type, from_stage, to_stage, occurred_at, recorded_at, paper_ref, note, profiles!candidate_events_actor_id_fkey(display_name)",
      )
      .eq("candidate_id", candidateRow.id)
      .order("occurred_at", { ascending: false })
      .limit(100),
    supabase
      .from("interviews")
      .select("id, scheduled_at, interviewer_type, manager_name, attended, decision, decision_at")
      .eq("candidate_id", candidateRow.id)
      .order("scheduled_at", { ascending: false })
      .limit(20),
    supabase
      .from("employments")
      .select(
        "contract_signed_at, training_status, training_at, work_started_at, retention_due_at, retention_status, left_at",
      )
      .eq("candidate_id", candidateRow.id)
      .maybeSingle(),
  ]);

  const job = unwrapSingle(candidateRow.jobs);
  const family = unwrapSingle(job?.job_families);
  const source = unwrapSingle(candidateRow.sources);
  const request = unwrapSingle(candidateRow.hiring_requests);
  const owner = unwrapSingle(candidateRow.profiles);

  const callLogs: CandidateCallLogItem[] = allowPhones
    ? ((callLogsResult.data ?? []) as unknown as CallLogJoinRow[]).map((row) => ({
        id: row.id,
        outcome: row.outcome,
        note: row.note,
        calledAt: row.called_at,
        nextFollowupAt: row.next_followup_at,
        recruiterName: unwrapSingle(row.profiles)?.display_name ?? null,
      }))
    : [];

  const events: CandidateEventItem[] = ((eventsResult.data ?? []) as unknown as EventJoinRow[]).map(
    (row) => ({
      id: row.id,
      eventType: row.event_type,
      fromStage: row.from_stage,
      toStage: row.to_stage,
      occurredAt: row.occurred_at,
      recordedAt: row.recorded_at,
      paperRef: row.paper_ref,
      note: row.note,
      actorName: unwrapSingle(row.profiles)?.display_name ?? null,
    }),
  );

  const interviews: CandidateInterviewItem[] = (interviewsResult.data ?? []).map((row) => ({
    id: row.id,
    scheduledAt: row.scheduled_at,
    interviewerType: row.interviewer_type,
    managerName: row.manager_name,
    attended: row.attended,
    decision: row.decision,
    decisionAt: row.decision_at,
  }));

  const employment: CandidateEmploymentItem | null = employmentResult.data
    ? {
        contractSignedAt: employmentResult.data.contract_signed_at,
        trainingStatus: employmentResult.data.training_status,
        trainingAt: employmentResult.data.training_at,
        workStartedAt: employmentResult.data.work_started_at,
        retentionDueAt: employmentResult.data.retention_due_at,
        retentionStatus: employmentResult.data.retention_status,
        leftAt: employmentResult.data.left_at,
      }
    : null;

  const candidateData: CandidateDetailData = {
    id: candidateRow.id,
    fullName: candidateRow.full_name,
    stage: candidateRow.stage,
    stageChangedAt: candidateRow.stage_changed_at,
    createdAt: candidateRow.created_at,
    requestId: candidateRow.request_id,
    department: request?.department ?? "",
    jobTitleAr: job?.title_ar ?? "",
    jobTitleEn: job?.title_en ?? "",
    familyNameAr: family?.name_ar ?? "",
    familyNameEn: family?.name_en ?? "",
    decisionTrack: job?.decision_track ?? "recruiter",
    volumeType: job?.volume_type ?? "single",
    sourceNameAr: source?.name_ar ?? "",
    sourceNameEn: source?.name_en ?? "",
    ownerId: candidateRow.owner_id,
    ownerName: owner?.display_name ?? null,
    phoneE164: allowPhones ? (candidateRow.phone_e164 ?? null) : null,
    phoneDisplay: allowPhones ? formatAuthorizedPhone(candidateRow.phone_e164) : null,
    callLogs,
    events,
    interviews,
    employment,
  };

  return (
    <CandidateDetail
      candidate={candidateData}
      canMutate={allowMutate}
      canViewPhones={allowPhones}
      showOwner={showOwner}
      interviewSlot={
        <InterviewPanel
          candidateId={candidateData.id}
          candidateDisplayName={candidateData.fullName ?? undefined}
          stage={candidateData.stage}
          decisionTrack={candidateData.decisionTrack}
          latestInterview={candidateData.interviews[0] ?? null}
          canMutate={allowMutate}
          isAdminUser={isAdmin(profile.role)}
        />
      }
    />
  );
}
