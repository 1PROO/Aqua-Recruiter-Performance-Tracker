import { redirect } from "next/navigation";
import {
  aggregateRequestCandidateCounts,
  type AdminHiringRequestItem,
  type AdminRequestJobOption,
} from "@/components/features/admin/requests/request-schemas";
import { RequestsManager } from "@/components/features/admin/requests/requests-manager";
import { canAccessAdmin, getHomeRouteForRole } from "@/lib/permissions";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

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

  const [requestsResult, jobsResult] = await Promise.all([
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
  ]);

  const rawRequests = requestsResult.data ?? [];
  const requestIds = rawRequests.map((req) => req.id);

  let countsByRequest: Record<string, { hiredCount: number; activePipelineCount: number }> = {};
  let countsError = false;

  if (requestIds.length > 0) {
    const candidateRowsResult = await supabase
      .from("v_candidates_safe")
      .select("request_id, stage")
      .in("request_id", requestIds);

    if (candidateRowsResult.error) {
      countsError = true;
    } else {
      countsByRequest = aggregateRequestCandidateCounts(candidateRowsResult.data ?? []);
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
  const loadError = Boolean(requestsResult.error || jobsResult.error || countsError);

  return <RequestsManager initialRequests={initialRequests} jobs={jobs} loadError={loadError} />;
}
