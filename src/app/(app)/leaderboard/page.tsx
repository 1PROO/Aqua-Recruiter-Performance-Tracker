import { redirect } from "next/navigation";
import {
  buildLeaderboardData,
  parseLeaderboardPeriod,
  type BehaviorRatingServerRow,
} from "@/components/features/analytics/leaderboard-helpers";
import { LeaderboardView } from "@/components/features/analytics/leaderboard-view";
import { isValidRole, type UserRole } from "@/lib/permissions";
import { parseScoringConfig } from "@/lib/scoring";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface LeaderboardPageProps {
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

export default async function LeaderboardPage({ searchParams }: LeaderboardPageProps) {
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

  if (!profile || !profile.is_active) {
    redirect("/login");
  }

  const effectiveRole: UserRole | null =
    profile.role === "developer"
      ? "admin"
      : isValidRole(profile.role)
        ? profile.role
        : null;

  if (!effectiveRole) {
    redirect("/login");
  }

  const resolvedSearchParams = await searchParams;
  const period = parseLeaderboardPeriod(resolvedSearchParams.period);

  const [leaderboardRes, settingsRes, recruitersRes, behaviorRatings] = await Promise.all([
    supabase
      .from("v_team_leaderboard")
      .select(
        "recruiter_id, display_name, avatar_url, month_cairo, volume_type, registered_count, calls_count, answered_calls_count, interviews_scheduled_count, interviews_attended_count, sent_to_manager_count, accepted_count, contracts_signed_count, work_started_count, retained_30d_count, retention_matured_count, speed_days_sum, speed_sample_count",
      ),
    supabase.from("settings").select("key, value"),
    supabase.from("profiles").select("id").eq("role", "recruiter").eq("is_active", true),
    fetchServerBehaviorRatings(supabase),
  ]);

  const config = parseScoringConfig(settingsRes.data);
  const loadError = Boolean(leaderboardRes.error);

  const activeRecruiterIds =
    !recruitersRes.error && Array.isArray(recruitersRes.data)
      ? new Set(recruitersRes.data.map((row) => row.id))
      : null;

  const filteredLeaderboardRows = (leaderboardRes.data ?? []).filter(
    (row) => !activeRecruiterIds || activeRecruiterIds.has(row.recruiter_id),
  );

  const data = buildLeaderboardData({
    rows: filteredLeaderboardRows,
    behaviorRatings,
    config,
    period,
    currentUserId: profile.id,
    currentUserRole: effectiveRole,
  });

  return (
    <LeaderboardView
      period={period}
      entries={data.entries}
      currentUserEntry={data.currentUserEntry}
      badges={data.badges}
      summary={data.summary}
      isTop3Filtered={data.isTop3Filtered}
      totalTeamCount={data.totalTeamCount}
      loadError={loadError}
    />
  );
}
