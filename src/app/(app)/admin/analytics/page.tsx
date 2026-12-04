import { redirect } from "next/navigation";
import {
  buildAdminAnalyticsData,
  normalizeSafeCandidateRow,
  parseAdminAnalyticsFilters,
  type AdminAnalyticsRawSearchParams,
  type AdminProfileRowInput,
} from "@/components/features/analytics/analytics-helpers";
import { AdminAnalyticsView } from "@/components/features/analytics/admin-analytics-view";
import type { BehaviorRatingServerRow } from "@/components/features/analytics/leaderboard-helpers";
import {
  canAccessAdmin,
  canViewPhoneNumbers,
  getHomeRouteForRole,
  isValidRole,
  isViewer,
} from "@/lib/permissions";
import { parseScoringConfig } from "@/lib/scoring";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database.types";

export const dynamic = "force-dynamic";

interface AdminAnalyticsPageProps {
  searchParams: Promise<AdminAnalyticsRawSearchParams>;
}

interface SafeCandidateQueryRow {
  id: string;
  owner_id: string;
  job_id: string;
  request_id: string;
  source_id: string;
  created_at: string;
  stage: Database["public"]["Enums"]["candidate_stage"];
  jobs: { family_id: string } | { family_id: string }[] | null;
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

export default async function AdminAnalyticsPage({ searchParams }: AdminAnalyticsPageProps) {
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

  if (!canAccessAdmin(profile.role) && !isViewer(profile.role)) {
    redirect(getHomeRouteForRole(profile.role));
  }

  const resolvedSearchParams = await searchParams;

  const [
    funnelRes,
    familiesRes,
    profilesRes,
    settingsRes,
    behaviorRatings,
    eventsRes,
    candidatesRes,
    sourcesRes,
    employmentsRes,
  ] = await Promise.all([
    supabase
      .from("v_recruiter_funnel")
      .select(
        "recruiter_id, family_id, decision_track, volume_type, period_date, registered_count, calls_count, answered_calls_count, interviews_scheduled_count, interviews_attended_count, no_show_count, sent_to_manager_count, accepted_count, rejected_count, contracts_signed_count, training_attended_count, work_started_count, did_not_start_count, retained_30d_count, left_before_30d_count, retention_matured_count, speed_days_sum, speed_sample_count",
      ),
    supabase
      .from("job_families")
      .select("id, name_ar, name_en, sort_order")
      .order("sort_order", { ascending: true }),
    supabase
      .from("profiles")
      .select("id, display_name, role, is_active")
      .order("display_name", { ascending: true }),
    supabase.from("settings").select("key, value"),
    fetchServerBehaviorRatings(supabase),
    supabase
      .from("candidate_events")
      .select("candidate_id, event_type, from_stage, to_stage, occurred_at")
      .order("occurred_at", { ascending: true }),
    supabase
      .from("v_candidates_safe")
      .select("id, owner_id, job_id, request_id, source_id, created_at, stage, jobs(family_id)"),
    supabase
      .from("sources")
      .select("id, name_ar, name_en, is_active")
      .order("name_ar", { ascending: true }),
    supabase
      .from("employments")
      .select("candidate_id, retention_status, work_started_at, retention_due_at"),
  ]);

  const profileRows: AdminProfileRowInput[] = profilesRes.data ?? [];
  const familyRows = familiesRes.data ?? [];

  const validRecruiterIds = new Set(
    profileRows
      .filter((row) => row.role === "recruiter" && row.is_active)
      .map((row) => row.id),
  );
  const validFamilyIds = new Set(familyRows.map((row) => row.id));

  const filters = parseAdminAnalyticsFilters(resolvedSearchParams, {
    validRecruiterIds,
    validFamilyIds,
  });

  const config = parseScoringConfig(settingsRes.data);
  const safeCandidates = ((candidatesRes.data ?? []) as unknown as SafeCandidateQueryRow[]).map(
    normalizeSafeCandidateRow,
  );

  const loadError = Boolean(
    funnelRes.error ||
      familiesRes.error ||
      profilesRes.error ||
      eventsRes.error ||
      candidatesRes.error ||
      sourcesRes.error ||
      employmentsRes.error,
  );

  const data = buildAdminAnalyticsData({
    funnelRows: funnelRes.data ?? [],
    profiles: profileRows,
    jobFamilies: familyRows,
    behaviorRatings,
    config,
    filters,
    events: eventsRes.data ?? [],
    candidates: safeCandidates,
    sources: sourcesRes.data ?? [],
    employments: employmentsRes.data ?? [],
  });

  const canViewPhones = canViewPhoneNumbers(profile.role);

  return <AdminAnalyticsView data={data} loadError={loadError} canViewPhones={canViewPhones} />;
}
