import { redirect } from "next/navigation";
import { fetchQuickAddOptions } from "@/app/(app)/candidates/actions";
import {
  aggregateRequestCounts,
  sortRequestsByPriorityAndDate,
  unwrapSingle,
  type OpenRequestItem,
} from "@/components/features/candidates/home-requests-helpers";
import { OpenRequestsView } from "@/components/features/candidates/open-requests-view";
import { canMutate, isValidRole } from "@/lib/permissions";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";
import type { CandidateStage } from "@/lib/theme/theme";
import type { Enums } from "@/types/database.types";

export const dynamic = "force-dynamic";

type JobFamilyJoin = { id: string; name_ar: string; name_en: string } | null;
type JobJoin = {
  id: string;
  title_ar: string;
  title_en: string;
  decision_track: Enums<"decision_track">;
  volume_type: Enums<"volume_type">;
  level: Enums<"job_level">;
  job_families: JobFamilyJoin | JobFamilyJoin[];
} | null;

interface RawRequestRow {
  id: string;
  department: string;
  headcount: number;
  priority: Enums<"request_priority">;
  target_date: string | null;
  status: Enums<"request_status">;
  notes: string | null;
  created_at: string;
  closed_at: string | null;
  jobs: JobJoin | JobJoin[];
}

export default async function RequestsPage() {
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

  const allowMutate = canMutate(profile.role);

  const [requestsResult, quickAddOptions] = await Promise.all([
    supabase
      .from("hiring_requests")
      .select(
        "id, department, headcount, priority, target_date, status, notes, created_at, closed_at, jobs(id, title_ar, title_en, decision_track, volume_type, level, job_families(id, name_ar, name_en))",
      )
      .order("created_at", { ascending: false })
      .limit(200),
    allowMutate ? fetchQuickAddOptions() : Promise.resolve({ requests: [], sources: [] }),
  ]);

  const rawRequests = (requestsResult.data ?? []) as unknown as RawRequestRow[];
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
      const safeRows = (candidateRowsResult.data ?? []).filter(
        (row): row is { request_id: string; stage: CandidateStage } =>
          typeof row.request_id === "string" && typeof row.stage === "string",
      );
      countsByRequest = aggregateRequestCounts(safeRows);
    }
  }

  const mappedRequests: OpenRequestItem[] = rawRequests.map((row) => {
    const job = unwrapSingle(row.jobs);
    const family = unwrapSingle(job?.job_families);
    const counts = countsByRequest[row.id] ?? { hiredCount: 0, activePipelineCount: 0 };

    return {
      id: row.id,
      department: row.department,
      headcount: row.headcount,
      priority: row.priority,
      targetDate: row.target_date,
      status: row.status,
      notes: row.notes,
      createdAt: row.created_at,
      closedAt: row.closed_at,
      job: job
        ? {
            id: job.id,
            titleAr: job.title_ar,
            titleEn: job.title_en,
            decisionTrack: job.decision_track,
            volumeType: job.volume_type,
            level: job.level,
            familyNameAr: family?.name_ar ?? "",
            familyNameEn: family?.name_en ?? "",
          }
        : null,
      hiredCount: counts.hiredCount,
      activePipelineCount: counts.activePipelineCount,
    };
  });

  const sortedRequests = sortRequestsByPriorityAndDate(mappedRequests);
  const loadError = Boolean(requestsResult.error || countsError);

  return (
    <OpenRequestsView
      requests={sortedRequests}
      quickAddRequests={quickAddOptions.requests}
      quickAddSources={quickAddOptions.sources}
      canMutate={allowMutate}
      loadError={loadError}
    />
  );
}
