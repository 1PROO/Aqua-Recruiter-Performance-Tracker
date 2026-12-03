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
import { canMutate, isAdmin } from "@/lib/permissions";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";
import type { CandidateStage } from "@/lib/theme/theme";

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
