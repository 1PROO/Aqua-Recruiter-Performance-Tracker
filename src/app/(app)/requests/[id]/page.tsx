import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { fetchQuickAddOptions } from "@/app/(app)/candidates/actions";
import {
  aggregateRequestCounts,
  formatAuthorizedPhoneDisplay,
  unwrapSingle,
  type OpenRequestItem,
  type RequestCandidateItem,
} from "@/components/features/candidates/home-requests-helpers";
import { RequestDetailView } from "@/components/features/candidates/request-detail-view";
import { canMutate, canViewPhoneNumbers, isAdmin, isValidRole } from "@/lib/permissions";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";
import type { CandidateStage } from "@/lib/theme/theme";
import type { Enums } from "@/types/database.types";

export const dynamic = "force-dynamic";

const uuidSchema = z.string().uuid();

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
type SourceJoin = { name_ar: string; name_en: string } | null;
type OwnerJoin = { display_name: string } | null;

interface RawRequestDetailRow {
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

interface RawRequestCandidateRow {
  id: string;
  full_name: string | null;
  stage: CandidateStage;
  stage_changed_at: string;
  created_at: string;
  phone_e164?: string | null;
  sources: SourceJoin | SourceJoin[];
  profiles: OwnerJoin | OwnerJoin[];
}

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    notFound();
  }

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
  const allowPhones = canViewPhoneNumbers(profile.role);
  const showOwner = isAdmin(profile.role) || !allowPhones;

  const [requestResult, candidatesResult, quickAddOptions] = await Promise.all([
    supabase
      .from("hiring_requests")
      .select(
        "id, department, headcount, priority, target_date, status, notes, created_at, closed_at, jobs(id, title_ar, title_en, decision_track, volume_type, level, job_families(id, name_ar, name_en))",
      )
      .eq("id", id)
      .maybeSingle(),
    !allowPhones
      ? supabase
          .from("v_candidates_safe")
          .select(
            "id, full_name, stage, stage_changed_at, created_at, sources(name_ar, name_en), profiles!candidates_owner_id_fkey(display_name)",
          )
          .eq("request_id", id)
          .order("stage_changed_at", { ascending: false })
          .limit(200)
      : supabase
          .from("candidates")
          .select(
            "id, full_name, phone_e164, stage, stage_changed_at, created_at, sources(name_ar, name_en), profiles!candidates_owner_id_fkey(display_name)",
          )
          .eq("request_id", id)
          .order("stage_changed_at", { ascending: false })
          .limit(200),
    allowMutate ? fetchQuickAddOptions() : Promise.resolve({ requests: [], sources: [] }),
  ]);

  if (requestResult.error) {
    throw new Error("Failed to load hiring request");
  }

  const rawRequest = requestResult.data as unknown as RawRequestDetailRow | null;
  if (!rawRequest) {
    notFound();
  }

  const rawCandidates = (candidatesResult.data ?? []) as unknown as RawRequestCandidateRow[];
  const counts = aggregateRequestCounts(
    rawCandidates.map((row) => ({ request_id: rawRequest.id, stage: row.stage })),
  )[rawRequest.id] ?? { hiredCount: 0, activePipelineCount: 0 };

  const job = unwrapSingle(rawRequest.jobs);
  const family = unwrapSingle(job?.job_families);

  const requestItem: OpenRequestItem = {
    id: rawRequest.id,
    department: rawRequest.department,
    headcount: rawRequest.headcount,
    priority: rawRequest.priority,
    targetDate: rawRequest.target_date,
    status: rawRequest.status,
    notes: rawRequest.notes,
    createdAt: rawRequest.created_at,
    closedAt: rawRequest.closed_at,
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

  const candidates: RequestCandidateItem[] = rawCandidates.map((row) => {
    const source = unwrapSingle(row.sources);
    const owner = unwrapSingle(row.profiles);
    return {
      id: row.id,
      fullName: row.full_name,
      stage: row.stage,
      stageChangedAt: row.stage_changed_at,
      createdAt: row.created_at,
      sourceNameAr: source?.name_ar ?? "",
      sourceNameEn: source?.name_en ?? "",
      ownerName: owner?.display_name ?? null,
      phoneDisplay: allowPhones ? formatAuthorizedPhoneDisplay(row.phone_e164, true) : null,
    };
  });

  return (
    <RequestDetailView
      request={requestItem}
      candidates={candidates}
      quickAddRequests={quickAddOptions.requests}
      quickAddSources={quickAddOptions.sources}
      canMutate={allowMutate}
      canViewPhones={allowPhones}
      showOwner={showOwner}
      loadError={Boolean(candidatesResult.error)}
    />
  );
}
