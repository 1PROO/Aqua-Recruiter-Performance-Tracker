import { formatInTimeZone } from "date-fns-tz";
import { redirect } from "next/navigation";
import {
  ACTIVE_PIPELINE_CANDIDATE_STAGES,
  aggregateRequestCandidateCounts,
  type AdminHiringRequestItem,
  type AdminRequestJobOption,
} from "@/components/features/admin/requests/request-schemas";
import { RequestsManager } from "@/components/features/admin/requests/requests-manager";
import { APP_TIMEZONE, getCairoMonthStart } from "@/lib/dates";
import { canAccessAdmin, getHomeRouteForRole } from "@/lib/permissions";
import {
  buildRecommendationsByFamily,
  parseScoringConfig,
  type RecommendationRecruiterInput,
} from "@/lib/scoring";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function fetchCurrentMonthBehaviorRatings(
  supabase: Awaited<ReturnType<typeof createClient>>,
  monthDate: string,
): Promise<Record<string, number>> {
  const toLookup = (rows: ReadonlyArray<{ recruiter_id: string; score: number }> | null) => {
    const lookup: Record<string, number> = {};
    for (const row of rows ?? []) {
      if (row.recruiter_id && Number.isFinite(row.score)) {
        lookup[row.recruiter_id] = row.score;
      }
    }
    return lookup;
  };

  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const adminClient = createAdminClient();
      const { data, error } = await adminClient
        .from("behavior_ratings")
        .select("recruiter_id, score")
        .eq("month", monthDate);
      if (!error && Array.isArray(data)) {
        return toLookup(data);
      }
    }
  } catch {
    // Fall back cleanly when service-role credentials are unavailable in local/test environments.
  }

  try {
    const { data, error } = await supabase
      .from("behavior_ratings")
      .select("recruiter_id, score")
      .eq("month", monthDate);
    if (!error && Array.isArray(data)) {
      return toLookup(data);
    }
  } catch {
    return {};
  }

  return {};
}

export default async function AdminRequestsPage() {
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

  if (!canAccessAdmin(profile.role)) {
    redirect(getHomeRouteForRole(profile?.role));
  }

  const currentCairoMonthDate = formatInTimeZone(
    getCairoMonthStart(new Date()),
    APP_TIMEZONE,
    "yyyy-MM-01",
  );

  const [
    requestsResult,
    jobsResult,
    candidateRowsResult,
    recruitersResult,
    funnelResult,
    settingsResult,
    behaviorByRecruiter,
  ] = await Promise.all([
    supabase
      .from("hiring_requests")
      .select(
        "id, job_id, department, headcount, priority, target_date, status, notes, created_by, closed_at, created_at, jobs(id, title_ar, title_en, decision_track, volume_type, level, job_families(id, name_ar, name_en))",
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("jobs")
      .select(
        "id, title_ar, title_en, decision_track, volume_type, level, is_active, job_families(id, name_ar, name_en)",
      )
      .eq("is_active", true)
      .order("title_ar", { ascending: true }),
    supabase.from("v_candidates_safe").select("owner_id, request_id, stage"),
    supabase
      .from("profiles")
      .select("id, display_name, avatar_url")
      .eq("role", "recruiter")
      .eq("is_active", true)
      .order("display_name", { ascending: true }),
    supabase
      .from("v_recruiter_funnel")
      .select(
        "recruiter_id, family_id, decision_track, volume_type, period_date, registered_count, calls_count, answered_calls_count, interviews_scheduled_count, interviews_attended_count, no_show_count, sent_to_manager_count, accepted_count, rejected_count, contracts_signed_count, training_attended_count, work_started_count, did_not_start_count, retained_30d_count, left_before_30d_count, retention_matured_count, speed_days_sum, speed_sample_count",
      ),
    supabase.from("settings").select("key, value"),
    fetchCurrentMonthBehaviorRatings(supabase, currentCairoMonthDate),
  ]);

  const rawRequests = requestsResult.data ?? [];
  const countsError = Boolean(candidateRowsResult.error);
  const candidateRows = candidateRowsResult.data ?? [];
  const countsByRequest = aggregateRequestCandidateCounts(candidateRows);

  const workloadByRecruiter: Record<string, number> = {};
  for (const row of candidateRows) {
    if (row.owner_id && ACTIVE_PIPELINE_CANDIDATE_STAGES.has(row.stage)) {
      workloadByRecruiter[row.owner_id] = (workloadByRecruiter[row.owner_id] ?? 0) + 1;
    }
  }

  const initialRequests: AdminHiringRequestItem[] = rawRequests.map((req) => {
    const counts = countsByRequest[req.id] ?? { hiredCount: 0, activePipelineCount: 0 };
    return {
      id: req.id,
      job_id: req.job_id,
      department: req.department,
      headcount: req.headcount,
      priority: req.priority,
      target_date: req.target_date,
      status: req.status,
      notes: req.notes,
      created_by: req.created_by,
      closed_at: req.closed_at,
      created_at: req.created_at,
      job: req.jobs,
      hiredCount: counts.hiredCount,
      activePipelineCount: counts.activePipelineCount,
    };
  });

  const jobs: AdminRequestJobOption[] = jobsResult.data ?? [];
  const familyIds = Array.from(
    new Set([
      ...jobs.map((job) => job.job_families?.id).filter((id): id is string => Boolean(id)),
      ...rawRequests
        .map((req) => req.jobs?.job_families?.id)
        .filter((id): id is string => Boolean(id)),
    ]),
  );

  const recruiters: RecommendationRecruiterInput[] = (recruitersResult.data ?? []).map((row) => ({
    id: row.id,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    isActive: true,
  }));

  const scoringConfig = parseScoringConfig(settingsResult.data);
  const recommendationsByFamily = buildRecommendationsByFamily({
    familyIds,
    recruiters,
    funnelRows: funnelResult.data ?? [],
    workloadByRecruiter,
    behaviorByRecruiter,
    config: scoringConfig,
  });

  const loadError = Boolean(requestsResult.error || jobsResult.error || countsError);

  return (
    <RequestsManager
      initialRequests={initialRequests}
      jobs={jobs}
      recommendationsByFamily={recommendationsByFamily}
      loadError={loadError}
    />
  );
}
