"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import {
  createJobFamilySchema,
  parseSettingsRows,
  saveOperationalTargetsSchema,
  saveTargetsRulesSchema,
  saveWeightsSchema,
  toggleJobActiveSchema,
  toggleSourceActiveSchema,
  updateJobFamilySchema,
  upsertJobSchema,
  upsertSourceSchema,
  type BulkWeights,
  type CreateJobFamilyInput,
  type JobCatalogItem,
  type JobFamilyItem,
  type LeaderboardMode,
  type SaveOperationalTargetsInput,
  type SaveTargetsRulesInput,
  type SaveWeightsInput,
  type ScoreTargets,
  type SingleWeights,
  type SourceCatalogItem,
  type ToggleJobActiveInput,
  type ToggleSourceActiveInput,
  type UpdateJobFamilyInput,
  type UpsertJobInput,
  type UpsertSourceInput,
} from "@/components/features/admin/settings/settings-schemas";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database.types";

type SettingsTranslator = Awaited<ReturnType<typeof getTranslations<"admin.settings">>>;

type AdminContext =
  | {
      ok: true;
      userId: string;
      actorRole: "admin" | "developer";
      supabase: Awaited<ReturnType<typeof createClient>>;
      adminClient: ReturnType<typeof createAdminClient>;
    }
  | {
      ok: false;
      error: string;
    };

export type SaveWeightsResult =
  | {
      ok: true;
      bulk: BulkWeights;
      single: SingleWeights;
    }
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string>;
    };

export type SaveTargetsRulesResult =
  | {
      ok: true;
      score_targets: ScoreTargets;
      min_sample: number;
      claim_window_days: number;
      retention_days: number;
      leaderboard_mode: LeaderboardMode;
    }
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string>;
    };

export type SaveOperationalTargetsResult =
  | {
      ok: true;
      monthly_leads: number;
      monthly_calls: number;
      claim_window_days: number;
    }
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string>;
    };

export type MutateJobFamilyResult =
  | { ok: true; family: JobFamilyItem }
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string>;
    };

export type MutateJobResult =
  | { ok: true; job: JobCatalogItem }
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string>;
    };

export type MutateSourceResult =
  | { ok: true; source: SourceCatalogItem }
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string>;
    };

async function requireActiveAdmin(t: SettingsTranslator): Promise<AdminContext> {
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
      actorRole: profile.role,
      supabase,
      adminClient: createAdminClient(),
    };
  } catch {
    return { ok: false, error: t("errors.serviceUnavailable") };
  }
}

function revalidateSettingsDependents(): void {
  revalidatePath("/admin/settings");
  revalidatePath("/admin/requests");
  revalidatePath("/requests");
  revalidatePath("/candidates");
  revalidatePath("/admin/audit");
  revalidatePath("/leaderboard");
}

function isUniqueViolation(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}

function mapSettingsValidationMessage(code: string, t: SettingsTranslator): string {
  switch (code) {
    case "weightInvalid":
      return t("validation.weightInvalid");
    case "bulkSumInvalid":
      return t("validation.bulkSumInvalid");
    case "singleSumInvalid":
      return t("validation.singleSumInvalid");
    case "monthlyLeadsInvalid":
      return t("validation.monthlyLeadsInvalid");
    case "monthlyCallsInvalid":
      return t("validation.monthlyCallsInvalid");
    case "speedDaysInvalid":
      return t("validation.speedDaysInvalid");
    case "minSampleInvalid":
      return t("validation.minSampleInvalid");
    case "claimWindowDaysInvalid":
      return t("validation.claimWindowDaysInvalid");
    case "retentionDaysInvalid":
      return t("validation.retentionDaysInvalid");
    case "leaderboardModeInvalid":
      return t("validation.leaderboardModeInvalid");
    case "nameArInvalid":
      return t("validation.nameArInvalid");
    case "nameEnInvalid":
      return t("validation.nameEnInvalid");
    case "sortOrderInvalid":
      return t("validation.sortOrderInvalid");
    case "familyIdInvalid":
      return t("validation.familyIdInvalid");
    case "titleArInvalid":
      return t("validation.titleArInvalid");
    case "titleEnInvalid":
      return t("validation.titleEnInvalid");
    case "levelInvalid":
      return t("validation.levelInvalid");
    case "decisionTrackInvalid":
      return t("validation.decisionTrackInvalid");
    case "volumeTypeInvalid":
      return t("validation.volumeTypeInvalid");
    case "jobIdInvalid":
      return t("validation.jobIdInvalid");
    case "sourceIdInvalid":
      return t("validation.sourceIdInvalid");
    default:
      return t("validation.summaryTitle");
  }
}

function buildFieldErrors(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>,
  t: SettingsTranslator,
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".");
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = mapSettingsValidationMessage(issue.message, t);
    }
  }
  return fieldErrors;
}

/**
 * Updates `score_weights_bulk` and `score_weights_single` in `settings`
 * after verifying each weight group sums to exact 100, and records an audit entry.
 */
export async function saveWeightsAction(input: SaveWeightsInput): Promise<SaveWeightsResult> {
  const t = await getTranslations("admin.settings");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  if (admin.actorRole !== "developer") {
    return { ok: false, error: t("errors.unauthorized") };
  }

  const parsed = saveWeightsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: t("validation.summaryTitle"),
      fieldErrors: buildFieldErrors(parsed.error.issues, t),
    };
  }

  const { bulk, single } = parsed.data;
  const { supabase, adminClient, userId } = admin;

  const { data: existingRows, error: fetchError } = await supabase
    .from("settings")
    .select("id, key, value")
    .in("key", ["score_weights_bulk", "score_weights_single"]);

  if (fetchError) {
    return { ok: false, error: t("errors.saveWeightsFailed") };
  }

  const existingParsed = parseSettingsRows(existingRows ?? []);
  const bulkExistingRow = (existingRows ?? []).find((row) => row.key === "score_weights_bulk");
  const nowIso = new Date().toISOString();

  const { data: upsertedRows, error: upsertError } = await supabase
    .from("settings")
    .upsert(
      [
        {
          key: "score_weights_bulk",
          value: { ...bulk },
          updated_at: nowIso,
        },
        {
          key: "score_weights_single",
          value: { ...single },
          updated_at: nowIso,
        },
      ],
      { onConflict: "key" },
    )
    .select("id, key");

  if (upsertError) {
    return { ok: false, error: t("errors.saveWeightsFailed") };
  }

  const upsertedBulkRow = (upsertedRows ?? []).find((row) => row.key === "score_weights_bulk");

  await adminClient.from("audit_log").insert({
    actor_id: userId,
    action: "settings.update_weights",
    entity: "settings",
    entity_id: upsertedBulkRow?.id ?? bulkExistingRow?.id ?? null,
    before: {
      score_weights_bulk: existingParsed.score_weights_bulk,
      score_weights_single: existingParsed.score_weights_single,
    } as unknown as Json,
    after: {
      score_weights_bulk: bulk,
      score_weights_single: single,
    } as unknown as Json,
  });

  revalidateSettingsDependents();

  return {
    ok: true,
    bulk,
    single,
  };
}

/**
 * Updates `score_targets`, `min_sample`, `claim_window_days`, `retention_days`,
 * and `leaderboard_mode` in `settings` (developer only) and records an audit log entry.
 */
export async function saveTargetsRulesAction(
  input: SaveTargetsRulesInput,
): Promise<SaveTargetsRulesResult> {
  const t = await getTranslations("admin.settings");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  if (admin.actorRole !== "developer") {
    return { ok: false, error: t("errors.unauthorized") };
  }

  const parsed = saveTargetsRulesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: t("validation.summaryTitle"),
      fieldErrors: buildFieldErrors(parsed.error.issues, t),
    };
  }

  const { score_targets, min_sample, claim_window_days, retention_days, leaderboard_mode } =
    parsed.data;
  const { supabase, adminClient, userId } = admin;

  const keys = [
    "score_targets",
    "min_sample",
    "claim_window_days",
    "retention_days",
    "leaderboard_mode",
  ];

  const { data: existingRows, error: fetchError } = await supabase
    .from("settings")
    .select("id, key, value")
    .in("key", keys);

  if (fetchError) {
    return { ok: false, error: t("errors.saveTargetsFailed") };
  }

  const existingParsed = parseSettingsRows(existingRows ?? []);
  const existingTargetsRow = (existingRows ?? []).find((row) => row.key === "score_targets");
  const nowIso = new Date().toISOString();

  const { data: upsertedRows, error: upsertError } = await supabase
    .from("settings")
    .upsert(
      [
        {
          key: "score_targets",
          value: { ...score_targets },
          updated_at: nowIso,
        },
        {
          key: "min_sample",
          value: min_sample,
          updated_at: nowIso,
        },
        {
          key: "claim_window_days",
          value: claim_window_days,
          updated_at: nowIso,
        },
        {
          key: "retention_days",
          value: retention_days,
          updated_at: nowIso,
        },
        {
          key: "leaderboard_mode",
          value: leaderboard_mode,
          updated_at: nowIso,
        },
      ],
      { onConflict: "key" },
    )
    .select("id, key");

  if (upsertError) {
    return { ok: false, error: t("errors.saveTargetsFailed") };
  }

  const upsertedTargetsRow = (upsertedRows ?? []).find((row) => row.key === "score_targets");

  await adminClient.from("audit_log").insert({
    actor_id: userId,
    action: "settings.update_targets_rules",
    entity: "settings",
    entity_id: upsertedTargetsRow?.id ?? existingTargetsRow?.id ?? null,
    before: {
      score_targets: existingParsed.score_targets,
      min_sample: existingParsed.min_sample,
      claim_window_days: existingParsed.claim_window_days,
      retention_days: existingParsed.retention_days,
      leaderboard_mode: existingParsed.leaderboard_mode,
    } as unknown as Json,
    after: {
      score_targets,
      min_sample,
      claim_window_days,
      retention_days,
      leaderboard_mode,
    } as unknown as Json,
  });

  revalidateSettingsDependents();

  return {
    ok: true,
    score_targets,
    min_sample,
    claim_window_days,
    retention_days,
    leaderboard_mode,
  };
}

/**
 * Updates operational targets (`monthly_leads`, `monthly_calls`, `claim_window_days`)
 * for admins and developers while preserving developer-managed scoring thresholds.
 */
export async function saveOperationalTargetsAction(
  input: SaveOperationalTargetsInput,
): Promise<SaveOperationalTargetsResult> {
  const t = await getTranslations("admin.settings");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  const parsed = saveOperationalTargetsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: t("validation.summaryTitle"),
      fieldErrors: buildFieldErrors(parsed.error.issues, t),
    };
  }

  const { monthly_leads, monthly_calls, claim_window_days } = parsed.data;
  const { supabase, adminClient, userId } = admin;

  const { data: existingRows, error: fetchError } = await supabase
    .from("settings")
    .select("id, key, value")
    .in("key", ["score_targets", "claim_window_days"]);

  if (fetchError) {
    return { ok: false, error: t("errors.saveTargetsFailed") };
  }

  const existingParsed = parseSettingsRows(existingRows ?? []);
  const existingTargetsRow = (existingRows ?? []).find((row) => row.key === "score_targets");
  const nextScoreTargets: ScoreTargets = {
    monthly_leads,
    monthly_calls,
    speed_days_single: existingParsed.score_targets.speed_days_single,
  };
  const nowIso = new Date().toISOString();

  const { data: upsertedRows, error: upsertError } = await supabase
    .from("settings")
    .upsert(
      [
        {
          key: "score_targets",
          value: { ...nextScoreTargets },
          updated_at: nowIso,
        },
        {
          key: "claim_window_days",
          value: claim_window_days,
          updated_at: nowIso,
        },
      ],
      { onConflict: "key" },
    )
    .select("id, key");

  if (upsertError) {
    return { ok: false, error: t("errors.saveTargetsFailed") };
  }

  const upsertedTargetsRow = (upsertedRows ?? []).find((row) => row.key === "score_targets");

  await adminClient.from("audit_log").insert({
    actor_id: userId,
    action: "settings.update_operational_targets",
    entity: "settings",
    entity_id: upsertedTargetsRow?.id ?? existingTargetsRow?.id ?? null,
    before: {
      score_targets: existingParsed.score_targets,
      claim_window_days: existingParsed.claim_window_days,
    } as unknown as Json,
    after: {
      score_targets: nextScoreTargets,
      claim_window_days,
    } as unknown as Json,
  });

  revalidateSettingsDependents();

  return {
    ok: true,
    monthly_leads,
    monthly_calls,
    claim_window_days,
  };
}

/**
 * Creates a new job family and logs the creation to `audit_log`.
 */
export async function createJobFamilyAction(
  input: CreateJobFamilyInput,
): Promise<MutateJobFamilyResult> {
  const t = await getTranslations("admin.settings");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  const parsed = createJobFamilySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: t("validation.summaryTitle"),
      fieldErrors: buildFieldErrors(parsed.error.issues, t),
    };
  }

  const { name_ar, name_en, sort_order } = parsed.data;
  const { supabase, adminClient, userId } = admin;

  const { data: inserted, error: insertError } = await supabase
    .from("job_families")
    .insert({
      name_ar,
      name_en,
      sort_order,
    })
    .select("id, name_ar, name_en, sort_order, created_at")
    .single();

  if (insertError || !inserted) {
    if (isUniqueViolation(insertError)) {
      return { ok: false, error: t("errors.familyDuplicate") };
    }
    return { ok: false, error: t("errors.familySaveFailed") };
  }

  await adminClient.from("audit_log").insert({
    actor_id: userId,
    action: "job_family.create",
    entity: "job_families",
    entity_id: inserted.id,
    before: null,
    after: {
      id: inserted.id,
      name_ar: inserted.name_ar,
      name_en: inserted.name_en,
      sort_order: inserted.sort_order,
    },
  });

  revalidateSettingsDependents();

  return { ok: true, family: inserted };
}

/**
 * Updates a job family's Arabic/English names and sort order, writing an audit entry.
 */
export async function updateJobFamilyAction(
  input: UpdateJobFamilyInput,
): Promise<MutateJobFamilyResult> {
  const t = await getTranslations("admin.settings");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  const parsed = updateJobFamilySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: t("validation.summaryTitle"),
      fieldErrors: buildFieldErrors(parsed.error.issues, t),
    };
  }

  const { id, name_ar, name_en, sort_order } = parsed.data;
  const { supabase, adminClient, userId } = admin;

  const { data: existing, error: existingError } = await supabase
    .from("job_families")
    .select("id, name_ar, name_en, sort_order")
    .eq("id", id)
    .maybeSingle();

  if (existingError || !existing) {
    return { ok: false, error: t("errors.familyNotFound") };
  }

  const { data: updated, error: updateError } = await supabase
    .from("job_families")
    .update({
      name_ar,
      name_en,
      sort_order,
    })
    .eq("id", id)
    .select("id, name_ar, name_en, sort_order, created_at")
    .single();

  if (updateError || !updated) {
    if (isUniqueViolation(updateError)) {
      return { ok: false, error: t("errors.familyDuplicate") };
    }
    return { ok: false, error: t("errors.familySaveFailed") };
  }

  await adminClient.from("audit_log").insert({
    actor_id: userId,
    action: "job_family.update",
    entity: "job_families",
    entity_id: updated.id,
    before: {
      name_ar: existing.name_ar,
      name_en: existing.name_en,
      sort_order: existing.sort_order,
    },
    after: {
      name_ar: updated.name_ar,
      name_en: updated.name_en,
      sort_order: updated.sort_order,
    },
  });

  revalidateSettingsDependents();

  return { ok: true, family: updated };
}

/**
 * Creates or updates a job in the catalog (including moving a job between families)
 * and logs before/after state to `audit_log`.
 */
export async function upsertJobAction(input: UpsertJobInput): Promise<MutateJobResult> {
  const t = await getTranslations("admin.settings");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  const parsed = upsertJobSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: t("validation.summaryTitle"),
      fieldErrors: buildFieldErrors(parsed.error.issues, t),
    };
  }

  const { id, title_ar, title_en, family_id, level, decision_track, volume_type, is_active } =
    parsed.data;
  const { supabase, adminClient, userId } = admin;

  const { data: familyRow, error: familyError } = await supabase
    .from("job_families")
    .select("id")
    .eq("id", family_id)
    .maybeSingle();

  if (familyError || !familyRow) {
    return {
      ok: false,
      error: t("errors.familyNotFound"),
      fieldErrors: { family_id: t("errors.familyNotFound") },
    };
  }

  if (id) {
    const { data: existing, error: existingError } = await supabase
      .from("jobs")
      .select("id, title_ar, title_en, family_id, level, decision_track, volume_type, is_active")
      .eq("id", id)
      .maybeSingle();

    if (existingError || !existing) {
      return { ok: false, error: t("errors.jobNotFound") };
    }

    const { data: updated, error: updateError } = await supabase
      .from("jobs")
      .update({
        title_ar,
        title_en,
        family_id,
        level,
        decision_track,
        volume_type,
        is_active,
      })
      .eq("id", id)
      .select(
        "id, title_ar, title_en, family_id, level, decision_track, volume_type, is_active, created_at",
      )
      .single();

    if (updateError || !updated) {
      if (isUniqueViolation(updateError)) {
        return {
          ok: false,
          error: t("errors.jobDuplicate"),
          fieldErrors: { title_ar: t("errors.jobDuplicate") },
        };
      }
      return { ok: false, error: t("errors.jobSaveFailed") };
    }

    await adminClient.from("audit_log").insert({
      actor_id: userId,
      action: "job.update",
      entity: "jobs",
      entity_id: updated.id,
      before: {
        title_ar: existing.title_ar,
        title_en: existing.title_en,
        family_id: existing.family_id,
        level: existing.level,
        decision_track: existing.decision_track,
        volume_type: existing.volume_type,
        is_active: existing.is_active,
      },
      after: {
        title_ar: updated.title_ar,
        title_en: updated.title_en,
        family_id: updated.family_id,
        level: updated.level,
        decision_track: updated.decision_track,
        volume_type: updated.volume_type,
        is_active: updated.is_active,
      },
    });

    revalidateSettingsDependents();

    return { ok: true, job: updated };
  }

  const { data: inserted, error: insertError } = await supabase
    .from("jobs")
    .insert({
      title_ar,
      title_en,
      family_id,
      level,
      decision_track,
      volume_type,
      is_active,
    })
    .select(
      "id, title_ar, title_en, family_id, level, decision_track, volume_type, is_active, created_at",
    )
    .single();

  if (insertError || !inserted) {
    if (isUniqueViolation(insertError)) {
      return {
        ok: false,
        error: t("errors.jobDuplicate"),
        fieldErrors: { title_ar: t("errors.jobDuplicate") },
      };
    }
    return { ok: false, error: t("errors.jobSaveFailed") };
  }

  await adminClient.from("audit_log").insert({
    actor_id: userId,
    action: "job.create",
    entity: "jobs",
    entity_id: inserted.id,
    before: null,
    after: {
      id: inserted.id,
      title_ar: inserted.title_ar,
      title_en: inserted.title_en,
      family_id: inserted.family_id,
      level: inserted.level,
      decision_track: inserted.decision_track,
      volume_type: inserted.volume_type,
      is_active: inserted.is_active,
    },
  });

  revalidateSettingsDependents();

  return { ok: true, job: inserted };
}

/**
 * Toggles a job's active status and records an audit entry.
 */
export async function toggleJobActiveAction(input: ToggleJobActiveInput): Promise<MutateJobResult> {
  const t = await getTranslations("admin.settings");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  const parsed = toggleJobActiveSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: t("validation.jobIdInvalid") };
  }

  const { id, is_active } = parsed.data;
  const { supabase, adminClient, userId } = admin;

  const { data: existing, error: existingError } = await supabase
    .from("jobs")
    .select("id, title_ar, is_active")
    .eq("id", id)
    .maybeSingle();

  if (existingError || !existing) {
    return { ok: false, error: t("errors.jobNotFound") };
  }

  const { data: updated, error: updateError } = await supabase
    .from("jobs")
    .update({ is_active })
    .eq("id", id)
    .select(
      "id, title_ar, title_en, family_id, level, decision_track, volume_type, is_active, created_at",
    )
    .single();

  if (updateError || !updated) {
    return { ok: false, error: t("errors.jobToggleFailed") };
  }

  await adminClient.from("audit_log").insert({
    actor_id: userId,
    action: "job.toggle_active",
    entity: "jobs",
    entity_id: updated.id,
    before: { is_active: existing.is_active },
    after: { is_active: updated.is_active },
  });

  revalidateSettingsDependents();

  return { ok: true, job: updated };
}

/**
 * Creates or updates a candidate source and records an audit log entry.
 */
export async function upsertSourceAction(input: UpsertSourceInput): Promise<MutateSourceResult> {
  const t = await getTranslations("admin.settings");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  const parsed = upsertSourceSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: t("validation.summaryTitle"),
      fieldErrors: buildFieldErrors(parsed.error.issues, t),
    };
  }

  const { id, name_ar, name_en, is_active } = parsed.data;
  const { supabase, adminClient, userId } = admin;

  if (id) {
    const { data: existing, error: existingError } = await supabase
      .from("sources")
      .select("id, name_ar, name_en, is_active")
      .eq("id", id)
      .maybeSingle();

    if (existingError || !existing) {
      return { ok: false, error: t("errors.sourceNotFound") };
    }

    const { data: updated, error: updateError } = await supabase
      .from("sources")
      .update({
        name_ar,
        name_en,
        is_active,
      })
      .eq("id", id)
      .select("id, name_ar, name_en, is_active, created_at")
      .single();

    if (updateError || !updated) {
      if (isUniqueViolation(updateError)) {
        return { ok: false, error: t("errors.sourceDuplicate") };
      }
      return { ok: false, error: t("errors.sourceSaveFailed") };
    }

    await adminClient.from("audit_log").insert({
      actor_id: userId,
      action: "source.update",
      entity: "sources",
      entity_id: updated.id,
      before: {
        name_ar: existing.name_ar,
        name_en: existing.name_en,
        is_active: existing.is_active,
      },
      after: {
        name_ar: updated.name_ar,
        name_en: updated.name_en,
        is_active: updated.is_active,
      },
    });

    revalidateSettingsDependents();

    return { ok: true, source: updated };
  }

  const { data: inserted, error: insertError } = await supabase
    .from("sources")
    .insert({
      name_ar,
      name_en,
      is_active,
    })
    .select("id, name_ar, name_en, is_active, created_at")
    .single();

  if (insertError || !inserted) {
    if (isUniqueViolation(insertError)) {
      return { ok: false, error: t("errors.sourceDuplicate") };
    }
    return { ok: false, error: t("errors.sourceSaveFailed") };
  }

  await adminClient.from("audit_log").insert({
    actor_id: userId,
    action: "source.create",
    entity: "sources",
    entity_id: inserted.id,
    before: null,
    after: {
      id: inserted.id,
      name_ar: inserted.name_ar,
      name_en: inserted.name_en,
      is_active: inserted.is_active,
    },
  });

  revalidateSettingsDependents();

  return { ok: true, source: inserted };
}

/**
 * Toggles a candidate source's active status and records an audit entry.
 */
export async function toggleSourceActiveAction(
  input: ToggleSourceActiveInput,
): Promise<MutateSourceResult> {
  const t = await getTranslations("admin.settings");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  const parsed = toggleSourceActiveSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: t("validation.sourceIdInvalid") };
  }

  const { id, is_active } = parsed.data;
  const { supabase, adminClient, userId } = admin;

  const { data: existing, error: existingError } = await supabase
    .from("sources")
    .select("id, name_ar, is_active")
    .eq("id", id)
    .maybeSingle();

  if (existingError || !existing) {
    return { ok: false, error: t("errors.sourceNotFound") };
  }

  const { data: updated, error: updateError } = await supabase
    .from("sources")
    .update({ is_active })
    .eq("id", id)
    .select("id, name_ar, name_en, is_active, created_at")
    .single();

  if (updateError || !updated) {
    return { ok: false, error: t("errors.sourceToggleFailed") };
  }

  await adminClient.from("audit_log").insert({
    actor_id: userId,
    action: "source.toggle_active",
    entity: "sources",
    entity_id: updated.id,
    before: { is_active: existing.is_active },
    after: { is_active: updated.is_active },
  });

  revalidateSettingsDependents();

  return { ok: true, source: updated };
}
