"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import {
  aggregateRequestCandidateCounts,
  changeHiringRequestStatusSchema,
  createHiringRequestSchema,
  updateHiringRequestSchema,
  type AdminHiringRequestItem,
  type ChangeHiringRequestStatusInput,
  type CreateHiringRequestInput,
  type UpdateHiringRequestInput,
} from "@/components/features/admin/requests/request-schemas";
import { canAccessAdmin } from "@/lib/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

type RequestsTranslator = Awaited<ReturnType<typeof getTranslations<"admin.requests">>>;

type AdminContext =
  | {
      ok: true;
      userId: string;
      supabase: Awaited<ReturnType<typeof createClient>>;
      adminClient: ReturnType<typeof createAdminClient>;
    }
  | {
      ok: false;
      error: string;
    };

type RequestFieldKey = "jobId" | "department" | "headcount" | "priority" | "targetDate" | "notes";

export type MutateRequestActionResult =
  | { ok: true; request: AdminHiringRequestItem }
  | {
      ok: false;
      error: string;
      fieldErrors?: Partial<Record<RequestFieldKey, string>>;
    };

const REQUEST_SELECT =
  "id, job_id, department, headcount, priority, target_date, status, notes, created_by, closed_at, created_at, jobs(id, title_ar, title_en, decision_track, volume_type, level, job_families(id, name_ar, name_en))" as const;

async function requireActiveAdmin(t: RequestsTranslator): Promise<AdminContext> {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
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

    if (profileError || !profile || !profile.is_active || !canAccessAdmin(profile.role)) {
      return { ok: false, error: t("errors.unauthorized") };
    }

    return {
      ok: true,
      userId: user.id,
      supabase,
      adminClient: createAdminClient(),
    };
  } catch {
    return { ok: false, error: t("errors.serviceUnavailable") };
  }
}

function mapValidationIssues(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>,
  t: RequestsTranslator,
): Partial<Record<RequestFieldKey, string>> {
  const fieldErrors: Partial<Record<RequestFieldKey, string>> = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (field === "jobId" && !fieldErrors.jobId) {
      fieldErrors.jobId = t("validation.jobIdInvalid");
    } else if (field === "department" && !fieldErrors.department) {
      fieldErrors.department = t("validation.departmentInvalid");
    } else if (field === "headcount" && !fieldErrors.headcount) {
      fieldErrors.headcount = t("validation.headcountInvalid");
    } else if (field === "priority" && !fieldErrors.priority) {
      fieldErrors.priority = t("validation.priorityInvalid");
    } else if (field === "targetDate" && !fieldErrors.targetDate) {
      fieldErrors.targetDate = t("validation.targetDateInvalid");
    } else if (field === "notes" && !fieldErrors.notes) {
      fieldErrors.notes = t("validation.notesInvalid");
    }
  }
  return fieldErrors;
}

/**
 * Opens a new hiring request (always `open` initially) and writes an audit entry.
 */
export async function createHiringRequestAction(
  input: CreateHiringRequestInput,
): Promise<MutateRequestActionResult> {
  const t = await getTranslations("admin.requests");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  const parsed = createHiringRequestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: t("validation.summaryTitle"),
      fieldErrors: mapValidationIssues(parsed.error.issues, t),
    };
  }

  const { jobId, department, headcount, priority, targetDate, notes } = parsed.data;
  const { supabase, adminClient, userId } = admin;

  const { data: jobRow, error: jobError } = await supabase
    .from("jobs")
    .select("id, is_active")
    .eq("id", jobId)
    .maybeSingle();

  if (jobError || !jobRow || !jobRow.is_active) {
    return {
      ok: false,
      error: t("errors.jobNotFound"),
      fieldErrors: { jobId: t("errors.jobNotFound") },
    };
  }

  const { data: inserted, error: insertError } = await supabase
    .from("hiring_requests")
    .insert({
      job_id: jobId,
      department,
      headcount,
      priority,
      target_date: targetDate,
      notes,
      status: "open",
      created_by: userId,
    })
    .select(REQUEST_SELECT)
    .single();

  if (insertError || !inserted) {
    return { ok: false, error: t("errors.createFailed") };
  }

  await adminClient.from("audit_log").insert({
    actor_id: userId,
    action: "request.create",
    entity: "hiring_requests",
    entity_id: inserted.id,
    before: null,
    after: {
      id: inserted.id,
      job_id: inserted.job_id,
      department: inserted.department,
      headcount: inserted.headcount,
      priority: inserted.priority,
      target_date: inserted.target_date,
      status: inserted.status,
      notes: inserted.notes,
    },
  });

  revalidatePath("/admin/requests");
  revalidatePath("/requests");

  return {
    ok: true,
    request: {
      id: inserted.id,
      job_id: inserted.job_id,
      department: inserted.department,
      headcount: inserted.headcount,
      priority: inserted.priority,
      target_date: inserted.target_date,
      status: inserted.status,
      notes: inserted.notes,
      created_by: inserted.created_by,
      closed_at: inserted.closed_at,
      created_at: inserted.created_at,
      job: inserted.jobs,
      hiredCount: 0,
      activePipelineCount: 0,
    },
  };
}

/**
 * Updates an existing hiring request and writes a before/after audit log entry.
 */
export async function updateHiringRequestAction(
  input: UpdateHiringRequestInput,
): Promise<MutateRequestActionResult> {
  const t = await getTranslations("admin.requests");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  const parsed = updateHiringRequestSchema.safeParse(input);
  if (!parsed.success) {
    const hasInvalidRequestId = parsed.error.issues.some((issue) => issue.path[0] === "requestId");
    if (hasInvalidRequestId) {
      return { ok: false, error: t("validation.requestIdInvalid") };
    }
    return {
      ok: false,
      error: t("validation.summaryTitle"),
      fieldErrors: mapValidationIssues(parsed.error.issues, t),
    };
  }

  const { requestId, jobId, department, headcount, priority, targetDate, notes } = parsed.data;
  const { supabase, adminClient, userId } = admin;

  const { data: existing, error: existingError } = await supabase
    .from("hiring_requests")
    .select("id, job_id, department, headcount, priority, target_date, notes")
    .eq("id", requestId)
    .maybeSingle();

  if (existingError || !existing) {
    return { ok: false, error: t("errors.notFound") };
  }

  const { data: jobRow, error: jobError } = await supabase
    .from("jobs")
    .select("id, is_active")
    .eq("id", jobId)
    .maybeSingle();

  if (jobError || !jobRow || (!jobRow.is_active && jobId !== existing.job_id)) {
    return {
      ok: false,
      error: t("errors.jobNotFound"),
      fieldErrors: { jobId: t("errors.jobNotFound") },
    };
  }

  const { data: updated, error: updateError } = await supabase
    .from("hiring_requests")
    .update({
      job_id: jobId,
      department,
      headcount,
      priority,
      target_date: targetDate,
      notes,
    })
    .eq("id", requestId)
    .select(REQUEST_SELECT)
    .single();

  if (updateError || !updated) {
    return { ok: false, error: t("errors.updateFailed") };
  }

  const { data: candidateRows } = await supabase
    .from("v_candidates_safe")
    .select("request_id, stage")
    .eq("request_id", requestId);

  const counts = aggregateRequestCandidateCounts(candidateRows ?? [])[requestId] ?? {
    hiredCount: 0,
    activePipelineCount: 0,
  };

  await adminClient.from("audit_log").insert({
    actor_id: userId,
    action: "request.update",
    entity: "hiring_requests",
    entity_id: updated.id,
    before: {
      job_id: existing.job_id,
      department: existing.department,
      headcount: existing.headcount,
      priority: existing.priority,
      target_date: existing.target_date,
      notes: existing.notes,
    },
    after: {
      job_id: updated.job_id,
      department: updated.department,
      headcount: updated.headcount,
      priority: updated.priority,
      target_date: updated.target_date,
      notes: updated.notes,
    },
  });

  revalidatePath("/admin/requests");
  revalidatePath("/requests");

  return {
    ok: true,
    request: {
      id: updated.id,
      job_id: updated.job_id,
      department: updated.department,
      headcount: updated.headcount,
      priority: updated.priority,
      target_date: updated.target_date,
      status: updated.status,
      notes: updated.notes,
      created_by: updated.created_by,
      closed_at: updated.closed_at,
      created_at: updated.created_at,
      job: updated.jobs,
      hiredCount: counts.hiredCount,
      activePipelineCount: counts.activePipelineCount,
    },
  };
}

/**
 * Transitions a hiring request between `open`, `closed`, and `cancelled`,
 * setting or clearing `closed_at` and writing an audit log entry.
 */
export async function changeHiringRequestStatusAction(
  input: ChangeHiringRequestStatusInput,
): Promise<MutateRequestActionResult> {
  const t = await getTranslations("admin.requests");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  const parsed = changeHiringRequestStatusSchema.safeParse(input);
  if (!parsed.success) {
    const isStatusIssue = parsed.error.issues.some((issue) => issue.path[0] === "status");
    return {
      ok: false,
      error: isStatusIssue ? t("validation.statusInvalid") : t("validation.requestIdInvalid"),
    };
  }

  const { requestId, status } = parsed.data;
  const { supabase, adminClient, userId } = admin;

  const { data: existing, error: existingError } = await supabase
    .from("hiring_requests")
    .select("id, status, closed_at")
    .eq("id", requestId)
    .maybeSingle();

  if (existingError || !existing) {
    return { ok: false, error: t("errors.notFound") };
  }

  const nextClosedAt =
    status === "closed" || status === "cancelled" ? new Date().toISOString() : null;

  const { data: updated, error: updateError } = await supabase
    .from("hiring_requests")
    .update({
      status,
      closed_at: nextClosedAt,
    })
    .eq("id", requestId)
    .select(REQUEST_SELECT)
    .single();

  if (updateError || !updated) {
    return { ok: false, error: t("errors.statusChangeFailed") };
  }

  const { data: candidateRows } = await supabase
    .from("v_candidates_safe")
    .select("request_id, stage")
    .eq("request_id", requestId);

  const counts = aggregateRequestCandidateCounts(candidateRows ?? [])[requestId] ?? {
    hiredCount: 0,
    activePipelineCount: 0,
  };

  await adminClient.from("audit_log").insert({
    actor_id: userId,
    action: "request.status_change",
    entity: "hiring_requests",
    entity_id: updated.id,
    before: {
      status: existing.status,
      closed_at: existing.closed_at,
    },
    after: {
      status: updated.status,
      closed_at: updated.closed_at,
    },
  });

  revalidatePath("/admin/requests");
  revalidatePath("/requests");

  return {
    ok: true,
    request: {
      id: updated.id,
      job_id: updated.job_id,
      department: updated.department,
      headcount: updated.headcount,
      priority: updated.priority,
      target_date: updated.target_date,
      status: updated.status,
      notes: updated.notes,
      created_by: updated.created_by,
      closed_at: updated.closed_at,
      created_at: updated.created_at,
      job: updated.jobs,
      hiredCount: counts.hiredCount,
      activePipelineCount: counts.activePipelineCount,
    },
  };
}
