"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import {
  bulkConfirmPendingSchema,
  confirmPendingSchema,
  isTransitionCompatible,
  type AdminPendingTargetStage,
  type BulkConfirmPendingInput,
  type ConfirmPendingInput,
} from "@/components/features/admin/pending/pending-schemas";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";
import type { CandidateStage } from "@/lib/theme/theme";

type PendingTranslator = Awaited<ReturnType<typeof getTranslations<"admin.pending">>>;

type AdminContext =
  | {
      ok: true;
      userId: string;
      supabase: Awaited<ReturnType<typeof createClient>>;
    }
  | {
      ok: false;
      error: string;
    };

export type PendingFieldKey = "candidateId" | "candidateIds" | "toStage" | "occurredAt" | "paperRef" | "note";

export type ConfirmPendingActionResult =
  | {
      ok: true;
      candidateId: string;
      toStage: AdminPendingTargetStage;
    }
  | {
      ok: false;
      error: string;
      fieldErrors?: Partial<Record<PendingFieldKey, string>>;
    };

export type BulkConfirmPendingActionResult =
  | {
      ok: true;
      confirmedIds: string[];
      failedIds: string[];
      toStage: AdminPendingTargetStage;
    }
  | {
      ok: false;
      error: string;
      confirmedIds: string[];
      failedIds: string[];
      fieldErrors?: Partial<Record<PendingFieldKey, string>>;
    };

async function requireActiveAdmin(t: PendingTranslator): Promise<AdminContext> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: t("errors.serviceUnavailable") };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { ok: false, error: t("errors.unauthorized") };
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, role, is_active")
      .eq("id", user.id)
      .maybeSingle();

    if (
      profileError ||
      !profile ||
      !profile.is_active ||
      (profile.role !== "admin" && profile.role !== "developer")
    ) {
      return { ok: false, error: t("errors.unauthorized") };
    }

    return {
      ok: true,
      userId: user.id,
      supabase,
    };
  } catch {
    return { ok: false, error: t("errors.serviceUnavailable") };
  }
}

function mapValidationIssues(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>,
  t: PendingTranslator,
): Partial<Record<PendingFieldKey, string>> {
  const fieldErrors: Partial<Record<PendingFieldKey, string>> = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (field === "candidateId" && !fieldErrors.candidateId) {
      fieldErrors.candidateId = t("validation.candidateIdInvalid");
    } else if (field === "candidateIds" && !fieldErrors.candidateIds) {
      fieldErrors.candidateIds = t("validation.candidateIdsInvalid");
    } else if (field === "toStage" && !fieldErrors.toStage) {
      fieldErrors.toStage = t("validation.toStageInvalid");
    } else if (field === "occurredAt" && !fieldErrors.occurredAt) {
      fieldErrors.occurredAt = t("validation.occurredAtInvalid");
    } else if (field === "paperRef" && !fieldErrors.paperRef) {
      fieldErrors.paperRef = t("validation.paperRefTooLong");
    } else if (field === "note" && !fieldErrors.note) {
      fieldErrors.note = t("validation.noteTooLong");
    }
  }
  return fieldErrors;
}

function isRpcSuccess(payload: unknown): boolean {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return false;
  }
  return (payload as Record<string, unknown>).ok === true;
}

function revalidatePendingAffectedPaths(candidateIds: ReadonlyArray<string>) {
  revalidatePath("/admin/pending");
  revalidatePath("/candidates");
  revalidatePath("/admin/requests");
  revalidatePath("/admin/audit");
  for (const id of candidateIds) {
    revalidatePath(`/candidates/${id}`);
  }
}

/**
 * Confirms a single pending admin decision/milestone via the atomic
 * `transition_candidate` RPC after verifying active admin permissions and stage compatibility.
 */
export async function confirmPendingAction(
  input: ConfirmPendingInput,
): Promise<ConfirmPendingActionResult> {
  const t = await getTranslations("admin.pending");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  const parsed = confirmPendingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: t("validation.summaryTitle"),
      fieldErrors: mapValidationIssues(parsed.error.issues, t),
    };
  }

  const { candidateId, toStage, occurredAt, paperRef, note, trainingNotAttended } = parsed.data;
  const { supabase } = admin;

  const { data: candidate, error: candidateError } = await supabase
    .from("v_candidates_safe")
    .select("id, stage")
    .eq("id", candidateId)
    .maybeSingle();

  if (candidateError || !candidate) {
    return { ok: false, error: t("errors.candidateNotFound") };
  }

  if (!isTransitionCompatible(candidate.stage, toStage, trainingNotAttended)) {
    return { ok: false, error: t("errors.staleTransition") };
  }

  const { data: rpcPayload, error: rpcError } = await supabase.rpc("transition_candidate", {
    p_candidate_id: candidateId,
    p_to_stage: toStage,
    p_occurred_at: occurredAt ?? undefined,
    p_paper_ref: paperRef || undefined,
    p_note: note || undefined,
    p_metadata: trainingNotAttended ? { training_not_attended: true } : {},
  });

  if (rpcError) {
    if (rpcError.code === "42501") {
      return { ok: false, error: t("errors.unauthorized") };
    }
    return { ok: false, error: t("errors.confirmFailed") };
  }

  if (!isRpcSuccess(rpcPayload)) {
    return { ok: false, error: t("errors.confirmFailed") };
  }

  revalidatePendingAffectedPaths([candidateId]);

  return {
    ok: true,
    candidateId,
    toStage,
  };
}

/**
 * Bulk-confirms compatible pending queue items via `transition_candidate` RPCs.
 * Skips items whose stage changed concurrently and reports confirmed vs failed IDs.
 */
export async function bulkConfirmPendingAction(
  input: BulkConfirmPendingInput,
): Promise<BulkConfirmPendingActionResult> {
  const t = await getTranslations("admin.pending");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error, confirmedIds: [], failedIds: [] };
  }

  const parsed = bulkConfirmPendingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: t("validation.summaryTitle"),
      confirmedIds: [],
      failedIds: [],
      fieldErrors: mapValidationIssues(parsed.error.issues, t),
    };
  }

  const { candidateIds, toStage, occurredAt, paperRef, note, trainingNotAttended } = parsed.data;
  const { supabase } = admin;

  const { data: candidateRows, error: fetchError } = await supabase
    .from("v_candidates_safe")
    .select("id, stage")
    .in("id", candidateIds);

  if (fetchError) {
    return {
      ok: false,
      error: t("errors.bulkFailed"),
      confirmedIds: [],
      failedIds: candidateIds,
    };
  }

  const stageById = new Map<string, CandidateStage>();
  for (const row of candidateRows ?? []) {
    stageById.set(row.id, row.stage);
  }

  const confirmedIds: string[] = [];
  const failedIds: string[] = [];

  for (const candidateId of candidateIds) {
    const currentStage = stageById.get(candidateId);
    if (!currentStage || !isTransitionCompatible(currentStage, toStage, trainingNotAttended)) {
      failedIds.push(candidateId);
      continue;
    }

    const { data: rpcPayload, error: rpcError } = await supabase.rpc("transition_candidate", {
      p_candidate_id: candidateId,
      p_to_stage: toStage,
      p_occurred_at: occurredAt ?? undefined,
      p_paper_ref: paperRef || undefined,
      p_note: note || undefined,
      p_metadata: trainingNotAttended ? { training_not_attended: true } : {},
    });

    if (rpcError || !isRpcSuccess(rpcPayload)) {
      failedIds.push(candidateId);
      continue;
    }

    confirmedIds.push(candidateId);
  }

  if (confirmedIds.length === 0) {
    return {
      ok: false,
      error: t("errors.bulkFailed"),
      confirmedIds: [],
      failedIds,
    };
  }

  revalidatePendingAffectedPaths(confirmedIds);

  return {
    ok: true,
    confirmedIds,
    failedIds,
    toStage,
  };
}
