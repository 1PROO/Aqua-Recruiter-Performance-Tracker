import { redirect } from "next/navigation";
import {
  getTodayCairoDateString,
  groupPendingCandidates,
  type RawPendingCandidateRow,
  type RawPendingEmploymentRow,
} from "@/components/features/admin/pending/pending-schemas";
import { PendingQueueView } from "@/components/features/admin/pending/pending-queue-view";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";
import type { CandidateStage } from "@/lib/theme/theme";

export const dynamic = "force-dynamic";

function resolveNonAdminRedirect(role: string): string {
  switch (role) {
    case "viewer":
      return "/leaderboard";
    case "recruiter":
      return "/home";
    default:
      return "/login";
  }
}

type JobJoin = { title_ar: string; title_en: string } | null;
type RequestJoin = { department: string } | null;
type ProfileJoin = { display_name: string } | null;

interface SafePendingCandidateQueryRow {
  id: string;
  full_name: string | null;
  stage: CandidateStage;
  stage_changed_at: string;
  created_at: string;
  request_id: string;
  owner_id: string;
  jobs: JobJoin | JobJoin[];
  hiring_requests: RequestJoin | RequestJoin[];
  profiles: ProfileJoin | ProfileJoin[];
}

function unwrapSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export default async function AdminPendingPage() {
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

  if (profile.role !== "admin" && profile.role !== "developer") {
    redirect(resolveNonAdminRedirect(profile.role));
  }

  const { data: candidateData, error: candidatesError } = await supabase
    .from("v_candidates_safe")
    .select(
      "id, full_name, stage, stage_changed_at, created_at, request_id, owner_id, jobs(title_ar, title_en), hiring_requests(department), profiles!candidates_owner_id_fkey(display_name)",
    )
    .in("stage", [
      "sent_to_manager",
      "accepted",
      "contract_signed",
      "training_attended",
      "working",
    ])
    .order("stage_changed_at", { ascending: true });

  const rawRows = (candidateData ?? []) as unknown as SafePendingCandidateQueryRow[];

  const mappedRows: RawPendingCandidateRow[] = rawRows.map((row) => {
    const job = unwrapSingle(row.jobs);
    const request = unwrapSingle(row.hiring_requests);
    const owner = unwrapSingle(row.profiles);
    return {
      id: row.id,
      full_name: row.full_name,
      stage: row.stage,
      stage_changed_at: row.stage_changed_at,
      created_at: row.created_at,
      request_id: row.request_id,
      owner_id: row.owner_id,
      jobTitleAr: job?.title_ar ?? "",
      jobTitleEn: job?.title_en ?? "",
      department: request?.department ?? "",
      ownerName: owner?.display_name ?? null,
    };
  });

  const employmentCandidateIds = mappedRows
    .filter(
      (row) =>
        row.stage === "contract_signed" ||
        row.stage === "training_attended" ||
        row.stage === "working",
    )
    .map((row) => row.id);

  let employmentsError = false;
  const employmentMap = new Map<string, RawPendingEmploymentRow>();

  if (employmentCandidateIds.length > 0) {
    const { data: employmentRows, error } = await supabase
      .from("employments")
      .select(
        "candidate_id, contract_signed_at, training_status, training_at, work_started_at, retention_due_at, retention_status",
      )
      .in("candidate_id", employmentCandidateIds);

    if (error) {
      employmentsError = true;
    } else {
      for (const emp of employmentRows ?? []) {
        employmentMap.set(emp.candidate_id, emp);
      }
    }
  }

  const now = new Date();
  const initialQueue = groupPendingCandidates(mappedRows, employmentMap, now);
  const defaultOccurredAt = getTodayCairoDateString(now);
  const loadError = Boolean(candidatesError || employmentsError);

  return (
    <PendingQueueView
      initialQueue={initialQueue}
      defaultOccurredAt={defaultOccurredAt}
      loadError={loadError}
    />
  );
}
