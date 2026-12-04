import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import {
  parseLeaderboardPeriod,
  type BehaviorRatingServerRow,
} from "@/components/features/analytics/leaderboard-helpers";
import {
  buildRecruiterProfileData,
  type RecruiterQuickLink,
} from "@/components/features/analytics/profile-helpers";
import { RecruiterProfileView } from "@/components/features/analytics/recruiter-profile-view";
import { isValidRole } from "@/lib/permissions";
import { parseScoringConfig } from "@/lib/scoring";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const uuidSchema = z.string().uuid();

interface ProfilePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ period?: string | string[] }>;
}

async function fetchServerBehaviorRatings(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<BehaviorRatingServerRow[]> {
  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const adminClient = createAdminClient();
      const { data, error } = await adminClient
        .from("behavior_ratings")
        .select("recruiter_id, month, score");
      if (!error && Array.isArray(data)) {
        return data;
      }
    }
  } catch {
    // Fall back cleanly when service-role credentials are unavailable in local/test environments.
  }

  try {
    const { data, error } = await supabase
      .from("behavior_ratings")
      .select("recruiter_id, month, score");
    if (!error && Array.isArray(data)) {
      return data;
    }
  } catch {
    return [];
  }

  return [];
}

export default async function RecruiterProfilePage({
  params,
  searchParams,
}: ProfilePageProps) {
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

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("id, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (
    !callerProfile ||
    !callerProfile.is_active ||
    (callerProfile.role !== "developer" && !isValidRole(callerProfile.role))
  ) {
    redirect("/login");
  }

  const resolvedParams = await params;
  const parsedId = uuidSchema.safeParse(resolvedParams.id);
  if (!parsedId.success) {
    notFound();
  }

  const targetId = parsedId.data;

  // Recruiters may only view their own profile.
  if (callerProfile.role === "recruiter" && targetId !== user.id) {
    redirect(`/profile/${user.id}`);
  }

  const { data: targetProfile } = await supabase
    .from("profiles")
    .select("id, username, display_name, role, avatar_url, is_active, created_at")
    .eq("id", targetId)
    .maybeSingle();

  if (
    !targetProfile ||
    (targetProfile.role !== "developer" && !isValidRole(targetProfile.role))
  ) {
    notFound();
  }

  if (targetProfile.role !== "recruiter") {
    const { data: recruitersData, error: recruitersError } = await supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url")
      .eq("role", "recruiter")
      .eq("is_active", true)
      .order("display_name", { ascending: true });

    const activeRecruiters: RecruiterQuickLink[] = (recruitersData ?? []).map((row) => ({
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      avatarUrl: row.avatar_url,
    }));

    return (
      <RecruiterProfileView
        data={null}
        nonRecruiterProfile={{
          id: targetProfile.id,
          username: targetProfile.username,
          displayName: targetProfile.display_name,
          role: targetProfile.role,
          avatarUrl: targetProfile.avatar_url,
          isActive: targetProfile.is_active,
          createdAt: targetProfile.created_at,
        }}
        activeRecruiters={activeRecruiters}
        loadError={Boolean(recruitersError)}
      />
    );
  }

  const resolvedSearchParams = await searchParams;
  const period = parseLeaderboardPeriod(resolvedSearchParams.period);

  const [funnelRes, familiesRes, targetBehaviorRes, leaderboardRes, settingsRes, teamBehaviorRatings] =
    await Promise.all([
      supabase
        .from("v_recruiter_funnel")
        .select(
          "recruiter_id, family_id, decision_track, volume_type, period_date, registered_count, calls_count, answered_calls_count, interviews_scheduled_count, interviews_attended_count, no_show_count, sent_to_manager_count, accepted_count, rejected_count, contracts_signed_count, training_attended_count, work_started_count, did_not_start_count, retained_30d_count, left_before_30d_count, retention_matured_count, speed_days_sum, speed_sample_count",
        )
        .eq("recruiter_id", targetProfile.id),
      supabase
        .from("job_families")
        .select("id, name_ar, name_en, sort_order")
        .order("sort_order", { ascending: true }),
      supabase
        .from("behavior_ratings")
        .select("month, score, note, created_at")
        .eq("recruiter_id", targetProfile.id)
        .order("month", { ascending: false }),
      supabase
        .from("v_team_leaderboard")
        .select(
          "recruiter_id, display_name, avatar_url, month_cairo, volume_type, registered_count, calls_count, answered_calls_count, interviews_scheduled_count, interviews_attended_count, sent_to_manager_count, accepted_count, contracts_signed_count, work_started_count, retained_30d_count, retention_matured_count, speed_days_sum, speed_sample_count",
        ),
      supabase.from("settings").select("key, value"),
      fetchServerBehaviorRatings(supabase),
    ]);

  const loadError = Boolean(funnelRes.error || leaderboardRes.error);
  const config = parseScoringConfig(settingsRes.data);

  const profileData = buildRecruiterProfileData({
    targetProfile,
    funnelRows: funnelRes.data ?? [],
    jobFamilies: familiesRes.data ?? [],
    targetBehaviorRatings: targetBehaviorRes.data ?? [],
    leaderboardRows: leaderboardRes.data ?? [],
    teamBehaviorRatings,
    config,
    period,
    currentUserId: callerProfile.id,
    currentUserRole: callerProfile.role,
  });

  return <RecruiterProfileView data={profileData} loadError={loadError} />;
}
