import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  buildAdminAnalyticsData,
  formatCairoDateString,
  parseAdminAnalyticsFilters,
  parseCairoDateBoundUtc,
  type AdminProfileRowInput,
} from "@/components/features/analytics/analytics-helpers";
import {
  buildCandidatesCsv,
  buildFunnelCsv,
  buildSourcesCsv,
  type CandidatesCsvRow,
  type CsvLocale,
  type FunnelCsvRow,
  type SourcesCsvRow,
} from "@/components/features/admin/export/csv-export";
import { DEFAULT_LOCALE, isValidLocale, LOCALE_COOKIE } from "@/i18n/config";
import {
  canAccessAdmin,
  canViewPhoneNumbers,
  isValidRole,
  isViewer,
} from "@/lib/permissions";
import { normalizeEgyptPhone } from "@/lib/phone";
import {
  computeContractsMetric,
  computeReachRateMetric,
  computeRetentionMetric,
  computeShowRateMetric,
  EMPTY_FUNNEL_COUNTS,
  parseScoringConfig,
  type FunnelCounts,
} from "@/lib/scoring";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const DATE_PARAM_RE = /^\d{4}-\d{2}-\d{2}$/;

const ExportQuerySchema = z.object({
  report: z.enum(["funnel", "sources", "candidates"]),
  locale: z.enum(["ar", "en"]).optional(),
  preset: z
    .enum(["today", "this_week", "this_month", "last_month", "all_time", "custom"])
    .optional(),
  from: z.string().regex(DATE_PARAM_RE).optional(),
  to: z.string().regex(DATE_PARAM_RE).optional(),
  recruiter: z.union([z.literal("all"), z.string().uuid()]).optional(),
  family: z.union([z.literal("all"), z.string().uuid()]).optional(),
});

function optionalParam(value: string | null): string | undefined {
  if (value === null) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function resolveExportLocale(
  explicitLocale: CsvLocale | undefined,
  request: NextRequest,
): CsvLocale {
  if (explicitLocale) {
    return explicitLocale;
  }
  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  return isValidLocale(cookieLocale) ? cookieLocale : DEFAULT_LOCALE;
}

function isWithinTimestampBounds(
  timestamp: string | null | undefined,
  fromMs: number | null,
  toMs: number | null,
): boolean {
  if (fromMs === null && toMs === null) {
    return true;
  }
  if (!timestamp) {
    return false;
  }
  const ms = Date.parse(timestamp);
  if (!Number.isFinite(ms)) {
    return false;
  }
  if (fromMs !== null && ms < fromMs) {
    return false;
  }
  if (toMs !== null && ms > toMs) {
    return false;
  }
  return true;
}

function toRatePct(rawRatePct: number | null): number | null {
  return rawRatePct !== null && Number.isFinite(rawRatePct) ? Math.round(rawRatePct) : null;
}

function formatExportPhone(phoneE164: string, phoneRaw: string): string {
  const normalized = normalizeEgyptPhone(phoneE164 || phoneRaw);
  if (normalized.valid) {
    return normalized.national;
  }
  return phoneE164 || phoneRaw;
}

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    return NextResponse.json({ error: "Failed to verify profile" }, { status: 500 });
  }

  if (!profile || !profile.is_active || !isValidRole(profile.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!canAccessAdmin(profile.role) && !isViewer(profile.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = request.nextUrl;
  const parsedQuery = ExportQuerySchema.safeParse({
    report: optionalParam(searchParams.get("report")),
    locale: optionalParam(searchParams.get("locale")),
    preset: optionalParam(searchParams.get("preset")),
    from: optionalParam(searchParams.get("from")),
    to: optionalParam(searchParams.get("to")),
    recruiter: optionalParam(searchParams.get("recruiter")),
    family: optionalParam(searchParams.get("family")),
  });

  if (!parsedQuery.success) {
    return NextResponse.json({ error: "Invalid export query parameters" }, { status: 400 });
  }

  const { report, locale: queryLocale, preset, from, to, recruiter, family } = parsedQuery.data;
  const locale = resolveExportLocale(queryLocale, request);

  const [profilesRes, familiesRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, display_name, role, is_active")
      .order("display_name", { ascending: true }),
    supabase
      .from("job_families")
      .select("id, name_ar, name_en, sort_order")
      .order("sort_order", { ascending: true }),
  ]);

  if (profilesRes.error || familiesRes.error) {
    return NextResponse.json({ error: "Failed to load report metadata" }, { status: 500 });
  }

  const profileRows: AdminProfileRowInput[] = profilesRes.data ?? [];
  const familyRows = familiesRes.data ?? [];

  const validRecruiterIds = new Set(
    profileRows
      .filter((row) => row.role === "recruiter" && row.is_active)
      .map((row) => row.id),
  );
  const validFamilyIds = new Set(familyRows.map((row) => row.id));

  const filters = parseAdminAnalyticsFilters(
    {
      preset,
      from,
      to,
      recruiter,
      family,
    },
    {
      validRecruiterIds,
      validFamilyIds,
    },
  );

  const fromBoundUtc = parseCairoDateBoundUtc(filters.fromDateStr, "start");
  const toBoundUtc = parseCairoDateBoundUtc(filters.toDateStr, "end");
  const fromMs = fromBoundUtc?.getTime() ?? null;
  const toMs = toBoundUtc?.getTime() ?? null;

  let csvContent = "";

  if (report === "funnel") {
    const [funnelRes, settingsRes, behaviorRes] = await Promise.all([
      supabase
        .from("v_recruiter_funnel")
        .select(
          "recruiter_id, family_id, decision_track, volume_type, period_date, registered_count, calls_count, answered_calls_count, interviews_scheduled_count, interviews_attended_count, no_show_count, sent_to_manager_count, accepted_count, rejected_count, contracts_signed_count, training_attended_count, work_started_count, did_not_start_count, retained_30d_count, left_before_30d_count, retention_matured_count, speed_days_sum, speed_sample_count",
        ),
      supabase.from("settings").select("key, value"),
      supabase.from("behavior_ratings").select("recruiter_id, month, score"),
    ]);

    if (funnelRes.error || settingsRes.error) {
      return NextResponse.json({ error: "Failed to load funnel report" }, { status: 500 });
    }

    const config = parseScoringConfig(settingsRes.data);
    const analyticsData = buildAdminAnalyticsData({
      funnelRows: funnelRes.data ?? [],
      profiles: profileRows,
      jobFamilies: familyRows,
      behaviorRatings: behaviorRes.data ?? [],
      config,
      filters,
    });

    const funnelCsvRows: FunnelCsvRow[] = analyticsData.recruiterBreakdown.map((row) => ({
      recruiterName: row.displayName,
      score: row.score,
      isProvisional: row.isProvisional,
      hasSufficientSample: row.hasSufficientSample,
      sampleCount: row.sampleCount,
      registeredCount: row.registeredCount,
      callsCount: row.callsCount,
      answeredCallsCount: row.answeredCallsCount,
      reachRatePct: row.reachRate.denominator > 0 ? row.reachRate.ratePct : null,
      interviewsScheduledCount: row.interviewsScheduledCount,
      interviewsAttendedCount: row.interviewsAttendedCount,
      showRatePct: row.showRate.denominator > 0 ? row.showRate.ratePct : null,
      contractsSignedCount: row.contractsSignedCount,
      retained30dCount: row.retained30dCount,
      retentionMaturedCount: row.retentionMaturedCount,
      periodStart: fromBoundUtc,
      periodEnd: toBoundUtc,
    }));

    csvContent = buildFunnelCsv({ rows: funnelCsvRows, locale });
  } else if (report === "sources") {
    const [sourcesRes, safeCandidatesRes, jobsRes, eventsRes, callsRes, employmentsRes] =
      await Promise.all([
        supabase
          .from("sources")
          .select("id, name_ar, name_en, is_active")
          .order("name_ar", { ascending: true }),
        supabase.from("v_candidates_safe").select("id, owner_id, job_id, source_id, created_at"),
        supabase.from("jobs").select("id, family_id"),
        supabase
          .from("candidate_events")
          .select("candidate_id, event_type, to_stage, occurred_at"),
        supabase.from("v_call_logs_safe").select("candidate_id, outcome, called_at"),
        supabase
          .from("employments")
          .select("candidate_id, work_started_at, retention_due_at, retention_status, left_at"),
      ]);

    if (
      sourcesRes.error ||
      safeCandidatesRes.error ||
      jobsRes.error ||
      eventsRes.error ||
      callsRes.error ||
      employmentsRes.error
    ) {
      return NextResponse.json({ error: "Failed to load sources report" }, { status: 500 });
    }

    const familyByJobId = new Map((jobsRes.data ?? []).map((job) => [job.id, job.family_id]));
    const candidateSourceMap = new Map<string, string>();
    const countsBySource = new Map<string, FunnelCounts>();
    const lastActivityBySource = new Map<string, number>();

    const touchSourceActivity = (sourceId: string, timestamp: string | null | undefined) => {
      if (!timestamp) {
        return;
      }
      const ms = Date.parse(timestamp);
      if (!Number.isFinite(ms)) {
        return;
      }
      const prev = lastActivityBySource.get(sourceId);
      if (prev === undefined || ms > prev) {
        lastActivityBySource.set(sourceId, ms);
      }
    };

    const getOrInitCounts = (sourceId: string): FunnelCounts => {
      const existing = countsBySource.get(sourceId);
      if (existing) {
        return existing;
      }
      const created: FunnelCounts = { ...EMPTY_FUNNEL_COUNTS };
      countsBySource.set(sourceId, created);
      return created;
    };

    for (const candidate of safeCandidatesRes.data ?? []) {
      const candidateFamilyId = familyByJobId.get(candidate.job_id) ?? null;
      if (filters.recruiterId !== "all" && candidate.owner_id !== filters.recruiterId) {
        continue;
      }
      if (filters.familyId !== "all" && candidateFamilyId !== filters.familyId) {
        continue;
      }
      candidateSourceMap.set(candidate.id, candidate.source_id);
      if (isWithinTimestampBounds(candidate.created_at, fromMs, toMs)) {
        touchSourceActivity(candidate.source_id, candidate.created_at);
      }
    }

    for (const event of eventsRes.data ?? []) {
      const sourceId = candidateSourceMap.get(event.candidate_id);
      if (!sourceId || !isWithinTimestampBounds(event.occurred_at, fromMs, toMs)) {
        continue;
      }
      const bucket = getOrInitCounts(sourceId);
      touchSourceActivity(sourceId, event.occurred_at);

      if (event.event_type === "registered") {
        bucket.registered_count += 1;
      }
      switch (event.to_stage) {
        case "interview_scheduled":
          bucket.interviews_scheduled_count += 1;
          break;
        case "interview_attended":
          bucket.interviews_attended_count += 1;
          break;
        case "no_show":
          bucket.no_show_count += 1;
          break;
        case "sent_to_manager":
          bucket.sent_to_manager_count += 1;
          break;
        case "accepted":
          bucket.accepted_count += 1;
          break;
        case "rejected":
          bucket.rejected_count += 1;
          break;
        case "contract_signed":
          bucket.contracts_signed_count += 1;
          break;
        case "training_attended":
          bucket.training_attended_count += 1;
          break;
        case "working":
          bucket.work_started_count += 1;
          break;
        case "did_not_start":
          bucket.did_not_start_count += 1;
          break;
        case "retained_30d":
          bucket.retained_30d_count += 1;
          break;
        case "left_before_30d":
          bucket.left_before_30d_count += 1;
          break;
        default:
          break;
      }
    }

    for (const call of callsRes.data ?? []) {
      const sourceId = candidateSourceMap.get(call.candidate_id);
      if (!sourceId || !isWithinTimestampBounds(call.called_at, fromMs, toMs)) {
        continue;
      }
      const bucket = getOrInitCounts(sourceId);
      touchSourceActivity(sourceId, call.called_at);
      bucket.calls_count += 1;
      if (
        call.outcome === "answered_interested" ||
        call.outcome === "answered_not_interested"
      ) {
        bucket.answered_calls_count += 1;
      }
    }

    const nowMs = Date.now();
    for (const employment of employmentsRes.data ?? []) {
      const sourceId = candidateSourceMap.get(employment.candidate_id);
      if (!sourceId || !employment.work_started_at) {
        continue;
      }
      const dueMs = employment.retention_due_at ? Date.parse(employment.retention_due_at) : NaN;
      const isMatured =
        employment.retention_status === "retained" ||
        employment.retention_status === "left" ||
        (Number.isFinite(dueMs) && dueMs <= nowMs);
      if (!isMatured) {
        continue;
      }
      const maturedDate =
        employment.left_at ?? employment.retention_due_at ?? employment.work_started_at;
      if (!isWithinTimestampBounds(maturedDate, fromMs, toMs)) {
        continue;
      }
      const bucket = getOrInitCounts(sourceId);
      bucket.retention_matured_count += 1;
    }

    const sourceRows: SourcesCsvRow[] = (sourcesRes.data ?? []).map((source) => {
      const counts = countsBySource.get(source.id) ?? EMPTY_FUNNEL_COUNTS;
      const reach = computeReachRateMetric(counts);
      const show = computeShowRateMetric(counts);
      const contracts = computeContractsMetric(counts);
      const retention = computeRetentionMetric(counts);
      const lastMs = lastActivityBySource.get(source.id);

      return {
        sourceName: locale === "en" ? source.name_en : source.name_ar,
        isActive: source.is_active,
        registeredCount: counts.registered_count,
        callsCount: counts.calls_count,
        answeredCallsCount: counts.answered_calls_count,
        reachRatePct: toRatePct(reach.rawRatePct),
        interviewsScheduledCount: counts.interviews_scheduled_count,
        interviewsAttendedCount: counts.interviews_attended_count,
        showRatePct: toRatePct(show.rawRatePct),
        acceptedCount: counts.accepted_count,
        contractsSignedCount: counts.contracts_signed_count,
        contractRatePct: toRatePct(contracts.rawRatePct),
        workStartedCount: counts.work_started_count,
        retained30dCount: counts.retained_30d_count,
        retentionMaturedCount: counts.retention_matured_count,
        retentionRatePct: toRatePct(retention.rawRatePct),
        lastActivityAt: lastMs !== undefined ? new Date(lastMs) : null,
      };
    });

    csvContent = buildSourcesCsv({ rows: sourceRows, locale });
  } else {
    const includePhone = canViewPhoneNumbers(profile.role);

    const [jobsRes, sourcesRes, requestsRes] = await Promise.all([
      supabase.from("jobs").select("id, title_ar, title_en, family_id"),
      supabase.from("sources").select("id, name_ar, name_en"),
      supabase.from("hiring_requests").select("id, department"),
    ]);

    if (jobsRes.error || sourcesRes.error || requestsRes.error) {
      return NextResponse.json({ error: "Failed to load candidates metadata" }, { status: 500 });
    }

    const profileMap = new Map(profileRows.map((row) => [row.id, row.display_name]));
    const familyMap = new Map(
      familyRows.map((row) => [row.id, locale === "en" ? row.name_en : row.name_ar]),
    );
    const jobMap = new Map(
      (jobsRes.data ?? []).map((row) => [
        row.id,
        {
          title: locale === "en" ? row.title_en : row.title_ar,
          familyId: row.family_id,
        },
      ]),
    );
    const sourceMap = new Map(
      (sourcesRes.data ?? []).map((row) => [
        row.id,
        locale === "en" ? row.name_en : row.name_ar,
      ]),
    );
    const requestMap = new Map((requestsRes.data ?? []).map((row) => [row.id, row.department]));

    const candidateCsvRows: CandidatesCsvRow[] = [];

    if (!includePhone) {
      // Viewer role: strictly query v_candidates_safe and never touch phone columns.
      const { data: safeRows, error: safeError } = await supabase
        .from("v_candidates_safe")
        .select(
          "id, full_name, stage, owner_id, job_id, source_id, request_id, created_at, stage_changed_at",
        )
        .order("created_at", { ascending: false });

      if (safeError) {
        return NextResponse.json({ error: "Failed to load candidates report" }, { status: 500 });
      }

      for (const row of safeRows ?? []) {
        const jobMeta = jobMap.get(row.job_id);
        if (filters.recruiterId !== "all" && row.owner_id !== filters.recruiterId) {
          continue;
        }
        if (filters.familyId !== "all" && jobMeta?.familyId !== filters.familyId) {
          continue;
        }
        if (!isWithinTimestampBounds(row.created_at, fromMs, toMs)) {
          continue;
        }

        candidateCsvRows.push({
          id: row.id,
          fullName: row.full_name,
          stage: row.stage,
          jobTitle: jobMeta?.title ?? "",
          familyName: jobMeta?.familyId ? (familyMap.get(jobMeta.familyId) ?? "") : "",
          sourceName: sourceMap.get(row.source_id) ?? "",
          recruiterName: profileMap.get(row.owner_id) ?? "",
          department: requestMap.get(row.request_id) ?? "",
          createdAt: row.created_at,
          stageChangedAt: row.stage_changed_at,
        });
      }
    } else {
      // Admin role: query candidates including phone columns and format national phone.
      const { data: adminRows, error: adminError } = await supabase
        .from("candidates")
        .select(
          "id, full_name, phone_e164, phone_raw, stage, owner_id, job_id, source_id, request_id, created_at, stage_changed_at",
        )
        .order("created_at", { ascending: false });

      if (adminError) {
        return NextResponse.json({ error: "Failed to load candidates report" }, { status: 500 });
      }

      for (const row of adminRows ?? []) {
        const jobMeta = jobMap.get(row.job_id);
        if (filters.recruiterId !== "all" && row.owner_id !== filters.recruiterId) {
          continue;
        }
        if (filters.familyId !== "all" && jobMeta?.familyId !== filters.familyId) {
          continue;
        }
        if (!isWithinTimestampBounds(row.created_at, fromMs, toMs)) {
          continue;
        }

        candidateCsvRows.push({
          id: row.id,
          fullName: row.full_name,
          phone: formatExportPhone(row.phone_e164, row.phone_raw),
          stage: row.stage,
          jobTitle: jobMeta?.title ?? "",
          familyName: jobMeta?.familyId ? (familyMap.get(jobMeta.familyId) ?? "") : "",
          sourceName: sourceMap.get(row.source_id) ?? "",
          recruiterName: profileMap.get(row.owner_id) ?? "",
          department: requestMap.get(row.request_id) ?? "",
          createdAt: row.created_at,
          stageChangedAt: row.stage_changed_at,
        });
      }
    }

    csvContent = buildCandidatesCsv({
      rows: candidateCsvRows,
      includePhone,
      locale,
    });
  }

  const dateStr = formatCairoDateString(new Date()) ?? new Date().toISOString().slice(0, 10);

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="aqua-${report}-${dateStr}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
