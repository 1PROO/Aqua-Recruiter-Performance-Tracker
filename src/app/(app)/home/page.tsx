import { redirect } from "next/navigation";
import { fetchQuickAddOptions } from "@/app/(app)/candidates/actions";
import {
  ACTIVE_PIPELINE_CANDIDATE_STAGES,
  computeCairoDayBounds,
  computeMonthlyInterviewAndConversionCounts,
  deduplicateAndSortFollowups,
  unwrapSingle,
  type RawFollowupRow,
  type RecruiterHomeKpis,
} from "@/components/features/candidates/home-requests-helpers";
import { RecruiterHomeView } from "@/components/features/candidates/recruiter-home-view";
import { getCairoMonthStart } from "@/lib/dates";
import {
  canMutate,
  canViewPhoneNumbers,
  getHomeRouteForRole,
  isValidRole,
} from "@/lib/permissions";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";
import type { CandidateStage } from "@/lib/theme/theme";
import type { Enums } from "@/types/database.types";

export const dynamic = "force-dynamic";

type JobJoin = { title_ar: string; title_en: string } | null;
type RequestJoin = { department: string } | null;

interface FollowupCandidateJoin {
  id: string;
  full_name: string | null;
  phone_e164?: string | null;
  stage: CandidateStage;
  owner_id: string;
  jobs: JobJoin | JobJoin[];
  hiring_requests: RequestJoin | RequestJoin[];
}

interface RawCallFollowupQueryRow {
  id: string;
  candidate_id: string;
  called_at: string;
  next_followup_at: string | null;
  note: string | null;
  outcome: Enums<"call_outcome">;
  candidates: FollowupCandidateJoin | FollowupCandidateJoin[];
}

export default async function HomePage() {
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
    .select("id, display_name, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !profile.is_active || !isValidRole(profile.role)) {
    redirect("/login");
  }

  if (!canMutate(profile.role)) {
    redirect(getHomeRouteForRole(profile.role));
  }

  const now = new Date();
  const monthStartIso = getCairoMonthStart(now).toISOString();
  const { todayStartUtc, tomorrowStartUtc } = computeCairoDayBounds(now);
  const allowPhones = canViewPhoneNumbers(profile.role);

  const [
    quickAddOptions,
    registeredRes,
    callsRes,
    stageEventsRes,
    followupsRes,
  ] = await Promise.all([
    fetchQuickAddOptions(),
    supabase
      .from("candidates")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id)
      .gte("created_at", monthStartIso),
    supabase
      .from("call_logs")
      .select("id", { count: "exact", head: true })
      .eq("recruiter_id", user.id)
      .gte("called_at", monthStartIso),
    supabase
      .from("candidate_events")
      .select("candidate_id, to_stage, candidates!inner(owner_id)")
      .eq("candidates.owner_id", user.id)
      .gte("occurred_at", monthStartIso)
      .in("to_stage", [
        "interview_scheduled",
        "interview_attended",
        "accepted",
        "contract_signed",
        "training_attended",
        "working",
        "retained_30d",
      ]),
    supabase
      .from("call_logs")
      .select(
        "id, candidate_id, called_at, next_followup_at, note, outcome, candidates!inner(id, full_name, phone_e164, stage, owner_id, jobs(title_ar, title_en), hiring_requests(department))",
      )
      .not("next_followup_at", "is", null)
      .lt("next_followup_at", tomorrowStartUtc.toISOString())
      .eq("candidates.owner_id", user.id)
      .in("candidates.stage", Array.from(ACTIVE_PIPELINE_CANDIDATE_STAGES))
      .order("called_at", { ascending: false })
      .limit(200),
  ]);

  const eventStats = computeMonthlyInterviewAndConversionCounts(stageEventsRes.data ?? []);
  const kpis: RecruiterHomeKpis = {
    registeredCount: registeredRes.count ?? 0,
    callsCount: callsRes.count ?? 0,
    interviewsCount: eventStats.interviewsCount,
    conversionsCount: eventStats.conversionsCount,
  };

  const rawFollowups = (followupsRes.data ?? []) as unknown as RawCallFollowupQueryRow[];
  const mappedRows: RawFollowupRow[] = [];

  for (const row of rawFollowups) {
    const candidate = unwrapSingle(row.candidates);
    if (!candidate || !row.next_followup_at) {
      continue;
    }

    const job = unwrapSingle(candidate.jobs);
    const request = unwrapSingle(candidate.hiring_requests);

    mappedRows.push({
      id: row.id,
      candidateId: candidate.id,
      fullName: candidate.full_name,
      stage: candidate.stage,
      jobTitleAr: job?.title_ar ?? "",
      jobTitleEn: job?.title_en ?? "",
      department: request?.department ?? "",
      calledAt: row.called_at,
      nextFollowupAt: row.next_followup_at,
      outcome: row.outcome,
      note: row.note,
      phoneE164: allowPhones ? (candidate.phone_e164 ?? null) : null,
    });
  }

  const followups = deduplicateAndSortFollowups(mappedRows, todayStartUtc, allowPhones);
  const loadError = Boolean(
    registeredRes.error || callsRes.error || stageEventsRes.error || followupsRes.error,
  );

  return (
    <RecruiterHomeView
      displayName={profile.display_name}
      kpis={kpis}
      followups={followups}
      quickAddRequests={quickAddOptions.requests}
      quickAddSources={quickAddOptions.sources}
      canViewPhones={allowPhones}
      loadError={loadError}
    />
  );
}
