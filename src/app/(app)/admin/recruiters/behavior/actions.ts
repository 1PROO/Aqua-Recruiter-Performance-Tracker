"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import {
  upsertBehaviorRatingSchema,
  type BehaviorRatingRecord,
  type UpsertBehaviorRatingInput,
} from "@/components/features/admin/recruiters/behavior-schemas";
import { canAccessAdmin } from "@/lib/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

type BehaviorTranslator = Awaited<ReturnType<typeof getTranslations<"admin.behavior">>>;
type BehaviorFieldKey = "score" | "note";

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

export type UpsertBehaviorRatingActionResult =
  | { ok: true; rating: BehaviorRatingRecord }
  | {
      ok: false;
      error: string;
      fieldErrors?: Partial<Record<BehaviorFieldKey, string>>;
    };

async function requireActiveAdmin(t: BehaviorTranslator): Promise<AdminContext> {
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

/**
 * Creates or updates a monthly 0-100 behavior rating for an active recruiter,
 * logs before/after state to `audit_log` without PII, and revalidates scoring pages.
 */
export async function upsertBehaviorRatingAction(
  input: UpsertBehaviorRatingInput,
): Promise<UpsertBehaviorRatingActionResult> {
  const t = await getTranslations("admin.behavior");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  const parsed = upsertBehaviorRatingSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<BehaviorFieldKey, string>> = {};
    let firstMessage: string | null = null;

    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "score" && !fieldErrors.score) {
        fieldErrors.score = t("validation.scoreInvalid");
        firstMessage ??= fieldErrors.score;
      } else if (field === "note" && !fieldErrors.note) {
        fieldErrors.note = t("validation.noteTooLong");
        firstMessage ??= fieldErrors.note;
      } else if (field === "recruiterId") {
        firstMessage ??= t("validation.recruiterIdInvalid");
      } else if (field === "month") {
        firstMessage ??= t("validation.monthInvalid");
      }
    }

    return {
      ok: false,
      error:
        Object.keys(fieldErrors).length > 0
          ? t("validation.summaryTitle")
          : (firstMessage ?? t("validation.summaryTitle")),
      fieldErrors: Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
    };
  }

  const { recruiterId, month, score, note } = parsed.data;
  const { userId: actorId, supabase, adminClient } = admin;

  const { data: targetProfile, error: targetError } = await adminClient
    .from("profiles")
    .select("id, role, is_active")
    .eq("id", recruiterId)
    .maybeSingle();

  if (
    targetError ||
    !targetProfile ||
    targetProfile.role !== "recruiter" ||
    !targetProfile.is_active
  ) {
    return { ok: false, error: t("errors.recruiterNotFound") };
  }

  const { data: existingRating, error: existingError } = await adminClient
    .from("behavior_ratings")
    .select("id, recruiter_id, month, score, note, rated_by, created_at")
    .eq("recruiter_id", recruiterId)
    .eq("month", month)
    .maybeSingle();

  if (existingError) {
    return { ok: false, error: t("errors.saveFailed") };
  }

  const { data: savedRating, error: upsertError } = await supabase
    .from("behavior_ratings")
    .upsert(
      {
        recruiter_id: recruiterId,
        month,
        score,
        note,
        rated_by: actorId,
      },
      { onConflict: "recruiter_id,month" },
    )
    .select("id, recruiter_id, month, score, note, rated_by, created_at")
    .single();

  if (upsertError || !savedRating) {
    return { ok: false, error: t("errors.saveFailed") };
  }

  await adminClient.from("audit_log").insert({
    actor_id: actorId,
    action: "behavior_rating.upsert",
    entity: "behavior_ratings",
    entity_id: savedRating.id,
    before: existingRating
      ? {
          recruiter_id: existingRating.recruiter_id,
          month: existingRating.month,
          score: existingRating.score,
          note: existingRating.note,
          rated_by: existingRating.rated_by,
        }
      : null,
    after: {
      recruiter_id: savedRating.recruiter_id,
      month: savedRating.month,
      score: savedRating.score,
      note: savedRating.note,
      rated_by: savedRating.rated_by,
    },
  });

  revalidatePath("/admin/recruiters/behavior");
  revalidatePath("/leaderboard");
  revalidatePath(`/profile/${recruiterId}`);

  return { ok: true, rating: savedRating };
}
