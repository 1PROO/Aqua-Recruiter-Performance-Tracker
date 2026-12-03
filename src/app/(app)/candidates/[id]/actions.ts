"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import {
  logCallSchema,
  recruiterTransitionSchema,
  resolveAutoTransitionStage,
  updateCandidateNameSchema,
  type LogCallInput,
  type RecruiterTransitionInput,
  type UpdateCandidateNameInput,
} from "@/components/features/calls/call-schemas";
import {
  recordInterviewAttendanceSchema,
  recordRecruiterDecisionSchema,
  scheduleInterviewSchema,
  sendToManagerSchema,
  type RecordInterviewAttendanceInput,
  type RecordRecruiterDecisionInput,
  type ScheduleInterviewInput,
  type SendToManagerInput,
} from "@/components/features/candidates/interview-schemas";
import { canMutate, isAdmin } from "@/lib/permissions";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";
import type { CandidateStage } from "@/lib/theme/theme";
import type { Enums } from "@/types/database.types";

export type CandidateMutationResult =
  | { status: "ok"; nextStage?: CandidateStage | null; fullName?: string | null }
  | { status: "validation_error"; message: string }
  | { status: "unauthorized"; message: string }
  | { status: "error"; message: string };

async function getAuthorizedMutatingClient() {
  if (!isSupabaseConfigured()) {
    return { error: "service" as const };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "unauthorized" as const };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || !profile.is_active || !canMutate(profile.role)) {
    return { error: "unauthorized" as const };
  }

  return { supabase, user, profile };
}

/**
 * Logs a recruiter/admin call outcome and automatically transitions the
 * candidate's stage via `transition_candidate` when warranted by the outcome.
 */
export async function logCallAction(input: LogCallInput): Promise<CandidateMutationResult> {
  const tCandidates = await getTranslations("candidates");
  const ctx = await getAuthorizedMutatingClient();

  if ("error" in ctx) {
    return {
      status: ctx.error === "service" ? "error" : "unauthorized",
      message:
        ctx.error === "service"
          ? tCandidates("errors.serviceUnavailable")
          : tCandidates("errors.unauthorized"),
    };
  }

  const parsed = logCallSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const message =
      issue?.message === "noteTooLong"
        ? tCandidates("calls.noteTooLong")
        : tCandidates("calls.errorToast");
    return { status: "validation_error", message };
  }

  const { supabase, user, profile } = ctx;
  const { candidateId, outcome, note, nextFollowupAt } = parsed.data;

  const { data: candidate, error: candidateError } = await supabase
    .from("candidates")
    .select("id, owner_id, stage")
    .eq("id", candidateId)
    .maybeSingle();

  if (candidateError || !candidate) {
    return { status: "error", message: tCandidates("calls.errorToast") };
  }

  if (!isAdmin(profile.role) && candidate.owner_id !== user.id) {
    return { status: "unauthorized", message: tCandidates("errors.unauthorized") };
  }

  const { error: insertError } = await supabase.from("call_logs").insert({
    candidate_id: candidate.id,
    recruiter_id: user.id,
    outcome,
    note: note ?? null,
    next_followup_at: nextFollowupAt ?? null,
  });

  if (insertError) {
    return { status: "error", message: tCandidates("calls.errorToast") };
  }

  const nextStage = resolveAutoTransitionStage(outcome, candidate.stage);
  if (nextStage) {
    const { error: rpcError } = await supabase.rpc("transition_candidate", {
      p_candidate_id: candidate.id,
      p_to_stage: nextStage,
      p_note: note ?? undefined,
    });

    if (rpcError) {
      return { status: "error", message: tCandidates("calls.errorToast") };
    }
  }

  revalidatePath("/candidates");
  revalidatePath(`/candidates/${candidate.id}`);
  revalidatePath("/home");

  return { status: "ok", nextStage };
}

/**
 * Transitions a candidate stage using the `transition_candidate` RPC for
 * recruiter-allowed screening stages.
 */
export async function recruiterTransitionAction(
  input: RecruiterTransitionInput,
): Promise<CandidateMutationResult> {
  const tCandidates = await getTranslations("candidates");
  const ctx = await getAuthorizedMutatingClient();

  if ("error" in ctx) {
    return {
      status: ctx.error === "service" ? "error" : "unauthorized",
      message:
        ctx.error === "service"
          ? tCandidates("errors.serviceUnavailable")
          : tCandidates("errors.unauthorized"),
    };
  }

  const parsed = recruiterTransitionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "validation_error",
      message: tCandidates("detail.actions.transitionError"),
    };
  }

  const { supabase } = ctx;
  const { candidateId, toStage, note } = parsed.data;

  const { data: rpcPayload, error: rpcError } = await supabase.rpc("transition_candidate", {
    p_candidate_id: candidateId,
    p_to_stage: toStage,
    p_note: note ?? undefined,
  });

  if (rpcError) {
    if (rpcError.code === "42501") {
      return { status: "unauthorized", message: tCandidates("errors.unauthorized") };
    }
    return { status: "error", message: tCandidates("detail.actions.transitionError") };
  }

  const record =
    typeof rpcPayload === "object" && rpcPayload !== null && !Array.isArray(rpcPayload)
      ? (rpcPayload as Record<string, unknown>)
      : null;

  if (!record || record.ok !== true) {
    return { status: "error", message: tCandidates("detail.actions.transitionError") };
  }

  revalidatePath("/candidates");
  revalidatePath(`/candidates/${candidateId}`);
  revalidatePath("/home");

  return { status: "ok", nextStage: toStage };
}

/**
 * Updates a candidate's optional full name (permitted for owner recruiter or admin).
 */
export async function updateCandidateNameAction(
  input: UpdateCandidateNameInput,
): Promise<CandidateMutationResult> {
  const tCandidates = await getTranslations("candidates");
  const ctx = await getAuthorizedMutatingClient();

  if ("error" in ctx) {
    return {
      status: ctx.error === "service" ? "error" : "unauthorized",
      message:
        ctx.error === "service"
          ? tCandidates("errors.serviceUnavailable")
          : tCandidates("errors.unauthorized"),
    };
  }

  const parsed = updateCandidateNameSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      status: "validation_error",
      message:
        issue?.message === "fullNameTooLong"
          ? tCandidates("errors.fullNameTooLong")
          : tCandidates("detail.nameError"),
    };
  }

  const { supabase, user, profile } = ctx;
  const { candidateId, fullName } = parsed.data;

  const { data: candidate, error: fetchError } = await supabase
    .from("candidates")
    .select("id, owner_id")
    .eq("id", candidateId)
    .maybeSingle();

  if (fetchError || !candidate) {
    return { status: "error", message: tCandidates("detail.nameError") };
  }

  if (!isAdmin(profile.role) && candidate.owner_id !== user.id) {
    return { status: "unauthorized", message: tCandidates("errors.unauthorized") };
  }

  const { error: updateError } = await supabase
    .from("candidates")
    .update({ full_name: fullName })
    .eq("id", candidateId);

  if (updateError) {
    return { status: "error", message: tCandidates("detail.nameError") };
  }

  revalidatePath("/candidates");
  revalidatePath(`/candidates/${candidateId}`);
  revalidatePath("/home");

  return { status: "ok", fullName };
}

async function fetchCandidateWithTrack(
  supabase: Awaited<ReturnType<typeof createClient>>,
  candidateId: string,
): Promise<{
  id: string;
  ownerId: string;
  decisionTrack: Enums<"decision_track">;
} | null> {
  const { data, error } = await supabase
    .from("candidates")
    .select("id, owner_id, jobs(decision_track)")
    .eq("id", candidateId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  const jobRecord = Array.isArray(data.jobs) ? data.jobs[0] : data.jobs;
  if (!jobRecord) {
    return null;
  }

  return {
    id: data.id,
    ownerId: data.owner_id,
    decisionTrack: jobRecord.decision_track,
  };
}

function isRpcOk(payload: unknown): boolean {
  return (
    typeof payload === "object" &&
    payload !== null &&
    !Array.isArray(payload) &&
    (payload as Record<string, unknown>).ok === true
  );
}

/**
 * Schedules a recruiter or department-manager interview and transitions the
 * candidate to `interview_scheduled`.
 */
export async function scheduleInterviewAction(
  input: ScheduleInterviewInput,
): Promise<CandidateMutationResult> {
  const tCandidates = await getTranslations("candidates");
  const ctx = await getAuthorizedMutatingClient();

  if ("error" in ctx) {
    return {
      status: ctx.error === "service" ? "error" : "unauthorized",
      message:
        ctx.error === "service"
          ? tCandidates("errors.serviceUnavailable")
          : tCandidates("errors.unauthorized"),
    };
  }

  const parsed = scheduleInterviewSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const message =
      issue?.message === "invalidScheduleDate"
        ? tCandidates("interviews.scheduledAtInvalid")
        : tCandidates("interviews.scheduleError");
    return { status: "validation_error", message };
  }

  const { supabase, user, profile } = ctx;
  const { candidateId, scheduledAt, managerName, note } = parsed.data;

  const candidate = await fetchCandidateWithTrack(supabase, candidateId);
  if (!candidate) {
    return { status: "error", message: tCandidates("interviews.scheduleError") };
  }

  if (!isAdmin(profile.role) && candidate.ownerId !== user.id) {
    return { status: "unauthorized", message: tCandidates("errors.unauthorized") };
  }

  const interviewerType: Enums<"interviewer_type"> =
    candidate.decisionTrack === "recruiter" ? "recruiter" : "dept_manager";

  const { error: insertError } = await supabase.from("interviews").insert({
    candidate_id: candidate.id,
    scheduled_at: scheduledAt,
    interviewer_type: interviewerType,
    decision: "pending",
    attended: null,
    manager_name: interviewerType === "dept_manager" ? (managerName ?? null) : null,
  });

  if (insertError) {
    return { status: "error", message: tCandidates("interviews.scheduleError") };
  }

  const { data: rpcPayload, error: rpcError } = await supabase.rpc("transition_candidate", {
    p_candidate_id: candidate.id,
    p_to_stage: "interview_scheduled",
    p_occurred_at: scheduledAt,
    p_note: note ?? undefined,
  });

  if (rpcError || !isRpcOk(rpcPayload)) {
    return { status: "error", message: tCandidates("interviews.scheduleError") };
  }

  revalidatePath("/candidates");
  revalidatePath(`/candidates/${candidate.id}`);
  revalidatePath("/home");

  return { status: "ok", nextStage: "interview_scheduled" };
}

/**
 * Records whether a candidate attended a scheduled interview (recruiter track
 * or admin override) and transitions to `interview_attended` or `no_show`.
 */
export async function recordInterviewAttendanceAction(
  input: RecordInterviewAttendanceInput,
): Promise<CandidateMutationResult> {
  const tCandidates = await getTranslations("candidates");
  const ctx = await getAuthorizedMutatingClient();

  if ("error" in ctx) {
    return {
      status: ctx.error === "service" ? "error" : "unauthorized",
      message:
        ctx.error === "service"
          ? tCandidates("errors.serviceUnavailable")
          : tCandidates("errors.unauthorized"),
    };
  }

  const parsed = recordInterviewAttendanceSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "validation_error", message: tCandidates("interviews.attendanceError") };
  }

  const { supabase, user, profile } = ctx;
  const { candidateId, interviewId, attended, note } = parsed.data;
  const adminUser = isAdmin(profile.role);

  const candidate = await fetchCandidateWithTrack(supabase, candidateId);
  if (!candidate) {
    return { status: "error", message: tCandidates("interviews.attendanceError") };
  }

  if (!adminUser && (candidate.ownerId !== user.id || candidate.decisionTrack !== "recruiter")) {
    return { status: "unauthorized", message: tCandidates("errors.unauthorized") };
  }

  const { error: updateError } = await supabase
    .from("interviews")
    .update({ attended })
    .eq("id", interviewId)
    .eq("candidate_id", candidate.id);

  if (updateError) {
    return { status: "error", message: tCandidates("interviews.attendanceError") };
  }

  const nextStage: CandidateStage = attended ? "interview_attended" : "no_show";

  const { data: rpcPayload, error: rpcError } = await supabase.rpc("transition_candidate", {
    p_candidate_id: candidate.id,
    p_to_stage: nextStage,
    p_note: note ?? undefined,
  });

  if (rpcError || !isRpcOk(rpcPayload)) {
    return { status: "error", message: tCandidates("interviews.attendanceError") };
  }

  revalidatePath("/candidates");
  revalidatePath(`/candidates/${candidate.id}`);
  revalidatePath("/home");

  return { status: "ok", nextStage };
}

/**
 * Records recruiter-track accept/reject decision (or admin override) via
 * `transition_candidate`, which atomically syncs the pending interview row.
 */
export async function recordRecruiterDecisionAction(
  input: RecordRecruiterDecisionInput,
): Promise<CandidateMutationResult> {
  const tCandidates = await getTranslations("candidates");
  const ctx = await getAuthorizedMutatingClient();

  if ("error" in ctx) {
    return {
      status: ctx.error === "service" ? "error" : "unauthorized",
      message:
        ctx.error === "service"
          ? tCandidates("errors.serviceUnavailable")
          : tCandidates("errors.unauthorized"),
    };
  }

  const parsed = recordRecruiterDecisionSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "validation_error", message: tCandidates("interviews.decisionError") };
  }

  const { supabase, user, profile } = ctx;
  const { candidateId, decision, note } = parsed.data;
  const adminUser = isAdmin(profile.role);

  const candidate = await fetchCandidateWithTrack(supabase, candidateId);
  if (!candidate) {
    return { status: "error", message: tCandidates("interviews.decisionError") };
  }

  if (!adminUser && (candidate.ownerId !== user.id || candidate.decisionTrack !== "recruiter")) {
    return { status: "unauthorized", message: tCandidates("errors.unauthorized") };
  }

  const { data: rpcPayload, error: rpcError } = await supabase.rpc("transition_candidate", {
    p_candidate_id: candidate.id,
    p_to_stage: decision,
    p_note: note ?? undefined,
  });

  if (rpcError) {
    if (rpcError.code === "42501") {
      return { status: "unauthorized", message: tCandidates("errors.unauthorized") };
    }
    return { status: "error", message: tCandidates("interviews.decisionError") };
  }

  if (!isRpcOk(rpcPayload)) {
    return { status: "error", message: tCandidates("interviews.decisionError") };
  }

  revalidatePath("/candidates");
  revalidatePath(`/candidates/${candidate.id}`);
  revalidatePath("/home");
  revalidatePath("/admin/pending");

  return { status: "ok", nextStage: decision };
}

/**
 * Transitions a manager-track candidate to `sent_to_manager` for offline
 * department-manager evaluation and admin pending-queue confirmation.
 */
export async function sendToManagerAction(
  input: SendToManagerInput,
): Promise<CandidateMutationResult> {
  const tCandidates = await getTranslations("candidates");
  const ctx = await getAuthorizedMutatingClient();

  if ("error" in ctx) {
    return {
      status: ctx.error === "service" ? "error" : "unauthorized",
      message:
        ctx.error === "service"
          ? tCandidates("errors.serviceUnavailable")
          : tCandidates("errors.unauthorized"),
    };
  }

  const parsed = sendToManagerSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "validation_error", message: tCandidates("interviews.sendToManagerError") };
  }

  const { supabase, user, profile } = ctx;
  const { candidateId, note } = parsed.data;

  const candidate = await fetchCandidateWithTrack(supabase, candidateId);
  if (!candidate) {
    return { status: "error", message: tCandidates("interviews.sendToManagerError") };
  }

  if (!isAdmin(profile.role) && candidate.ownerId !== user.id) {
    return { status: "unauthorized", message: tCandidates("errors.unauthorized") };
  }

  if (candidate.decisionTrack !== "manager") {
    return { status: "validation_error", message: tCandidates("interviews.sendToManagerError") };
  }

  const { data: rpcPayload, error: rpcError } = await supabase.rpc("transition_candidate", {
    p_candidate_id: candidate.id,
    p_to_stage: "sent_to_manager",
    p_note: note ?? undefined,
  });

  if (rpcError || !isRpcOk(rpcPayload)) {
    return { status: "error", message: tCandidates("interviews.sendToManagerError") };
  }

  revalidatePath("/candidates");
  revalidatePath(`/candidates/${candidate.id}`);
  revalidatePath("/home");
  revalidatePath("/admin/pending");

  return { status: "ok", nextStage: "sent_to_manager" };
}
