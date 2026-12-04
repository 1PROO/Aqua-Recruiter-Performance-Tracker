import { endOfDay } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import type { DateRangePreset } from "@/components/ui/date-range-picker";
import {
  APP_TIMEZONE,
  getCairoMonthStart,
  getCairoWeekStart,
  toCairoStartOfDayUtc,
} from "@/lib/dates";
import {
  aggregateFunnelCounts,
  computeContractsMetric,
  computeReachRateMetric,
  computeRecruiterScore,
  computeRetentionMetric,
  computeShowRateMetric,
  hasFunnelActivity,
  type FunnelCounts,
  type ScoringConfig,
} from "@/lib/scoring";
import {
  CANDIDATE_STAGES,
  HEATMAP_SCALE,
  type CandidateStage,
  type HeatmapStep,
} from "@/lib/theme/theme";
import type { Database } from "@/types/database.types";
import {
  normalizeMonthKey,
  type BehaviorRatingServerRow,
} from "./leaderboard-helpers";
import type { JobFamilyRowInput, RecruiterFunnelRowInput } from "./profile-helpers";

const MS_PER_DAY = 86_400_000;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ADMIN_ANALYTICS_PRESETS: readonly DateRangePreset[] = [
  "today",
  "this_week",
  "this_month",
  "last_month",
  "all_time",
  "custom",
] as const;

export const ADMIN_ANALYTICS_TABS = ["funnel", "timeInStage", "sources", "heatmap"] as const;
export type AdminAnalyticsTab = (typeof ADMIN_ANALYTICS_TABS)[number];

export interface AdminAnalyticsFilters {
  preset: DateRangePreset;
  fromDateStr: string | null;
  toDateStr: string | null;
  recruiterId: string;
  familyId: string;
  tab: AdminAnalyticsTab;
}

export interface AdminAnalyticsRawSearchParams {
  preset?: string | string[];
  from?: string | string[];
  to?: string | string[];
  recruiter?: string | string[];
  family?: string | string[];
  tab?: string | string[];
}

export interface ParseAdminAnalyticsFiltersOptions {
  validRecruiterIds?: ReadonlySet<string>;
  validFamilyIds?: ReadonlySet<string>;
  now?: Date;
}

export interface AdminProfileRowInput {
  id: string;
  display_name: string;
  role: Database["public"]["Enums"]["user_role"] | string;
  is_active: boolean;
}

export interface AdminFilterOption {
  id: string;
  label: string;
  labelEn?: string;
}

export interface AdminAnalyticsEventInput {
  candidate_id: string;
  event_type: string;
  from_stage: CandidateStage | null;
  to_stage: CandidateStage | null;
  occurred_at: string;
  owner_id?: string | null;
  family_id?: string | null;
}

export interface AdminSafeCandidateInput {
  id: string;
  owner_id: string;
  job_id: string;
  request_id: string;
  family_id: string | null;
  source_id?: string | null;
  created_at?: string | null;
  stage?: CandidateStage | null;
}

export interface AdminSourceRowInput {
  id: string;
  name_ar: string;
  name_en: string;
  is_active: boolean;
}

export interface AdminEmploymentRowInput {
  candidate_id: string;
  retention_status: Database["public"]["Enums"]["retention_status"];
  work_started_at: string | null;
  retention_due_at: string | null;
}

export interface AdminSourceAnalysisRow {
  sourceId: string;
  nameAr: string;
  nameEn: string;
  isActive: boolean;
  registeredCount: number;
  sharePct: number;
  scheduledCount: number;
  attendedCount: number;
  showRate: AdminRateSummary;
  workStartedCount: number;
  maturedCount: number;
  retainedCount: number;
  retentionRate: AdminRateSummary;
  hasSufficientRetentionSample: boolean;
  retentionPending: boolean;
}

export interface BuildSourceAnalysisInput {
  sources: readonly AdminSourceRowInput[];
  candidates: readonly AdminSafeCandidateInput[];
  events?: readonly AdminAnalyticsEventInput[];
  employments?: readonly AdminEmploymentRowInput[];
  filters: Pick<AdminAnalyticsFilters, "fromDateStr" | "toDateStr" | "recruiterId" | "familyId">;
  minSample?: number;
  now?: Date;
}

export interface BuildSourceAnalysisResult {
  sources: AdminSourceAnalysisRow[];
  totalRegistered: number;
  topVolumeSource: AdminSourceAnalysisRow | null;
  bestRetentionSource: AdminSourceAnalysisRow | null;
}

export interface RecruiterFamilyHeatmapCell {
  recruiterId: string;
  familyId: string;
  score: number | null;
  sampleCount: number;
  hasSufficientSample: boolean;
  isProvisional: boolean;
  insufficientData: boolean;
  scaleStep: HeatmapStep | null;
}

export interface RecruiterFamilyHeatmapRow {
  recruiterId: string;
  displayName: string;
  cells: RecruiterFamilyHeatmapCell[];
}

export interface RecruiterFamilyHeatmapColumn {
  familyId: string;
  nameAr: string;
  nameEn: string;
  sortOrder: number;
}

export interface BuildRecruiterFamilyHeatmapInput {
  funnelRows: readonly RecruiterFunnelRowInput[];
  profiles: readonly AdminProfileRowInput[];
  jobFamilies: readonly JobFamilyRowInput[];
  behaviorRatings?: readonly BehaviorRatingServerRow[];
  config: ScoringConfig;
  filters: Pick<AdminAnalyticsFilters, "fromDateStr" | "toDateStr" | "recruiterId" | "familyId">;
}

export interface BuildRecruiterFamilyHeatmapResult {
  minSample: number;
  rows: RecruiterFamilyHeatmapRow[];
  columns: RecruiterFamilyHeatmapColumn[];
  hasAnyActivity: boolean;
}

export interface AdminRateSummary {
  ratePct: number;
  numerator: number;
  denominator: number;
}

export interface AdminFunnelKpis {
  registeredCount: number;
  callsCount: number;
  reachRate: AdminRateSummary;
  showRate: AdminRateSummary;
  contractRate: AdminRateSummary;
  retentionRate: AdminRateSummary;
  retentionPending: boolean;
}

export interface AdminFunnelStepCounts {
  registered: number;
  interview_scheduled: number;
  interview_attended: number;
  accepted: number;
  contract_signed: number;
  working: number;
  retained_30d: number;
}

export interface AdminRecruiterBreakdownRow {
  recruiterId: string;
  displayName: string;
  score: number | null;
  isProvisional: boolean;
  hasSufficientSample: boolean;
  sampleCount: number;
  minSample: number;
  registeredCount: number;
  callsCount: number;
  answeredCallsCount: number;
  interviewsScheduledCount: number;
  interviewsAttendedCount: number;
  contractsSignedCount: number;
  retained30dCount: number;
  retentionMaturedCount: number;
  reachRate: AdminRateSummary;
  showRate: AdminRateSummary;
}

export interface AdminFamilyBreakdownRow {
  familyId: string;
  nameAr: string;
  nameEn: string;
  sampleCount: number;
  minSample: number;
  hasSufficientSample: boolean;
  registeredCount: number;
  reachRate: AdminRateSummary;
  showRate: AdminRateSummary;
  contractRate: AdminRateSummary;
  retentionRate: AdminRateSummary;
}

export interface StageDurationItem {
  stage: CandidateStage;
  sampleCount: number;
  avgDays: number;
  medianDays: number;
  minDays: number;
  maxDays: number;
  isBottleneck: boolean;
}

export interface StageDurationsResult {
  stages: StageDurationItem[];
  bottleneckStage: CandidateStage | null;
  maxAvgDays: number;
  totalTransitions: number;
}

export interface ComputeStageDurationsFilters {
  fromDateStr?: string | null;
  toDateStr?: string | null;
  recruiterId?: string;
  familyId?: string;
  candidatesById?: ReadonlyMap<string, Pick<AdminSafeCandidateInput, "owner_id" | "family_id">>;
}

export interface BuildAdminAnalyticsInput {
  funnelRows: readonly RecruiterFunnelRowInput[];
  profiles: readonly AdminProfileRowInput[];
  jobFamilies: readonly JobFamilyRowInput[];
  behaviorRatings?: readonly BehaviorRatingServerRow[];
  config: ScoringConfig;
  filters: AdminAnalyticsFilters;
  events?: readonly AdminAnalyticsEventInput[];
  candidates?: readonly AdminSafeCandidateInput[];
  sources?: readonly AdminSourceRowInput[];
  employments?: readonly AdminEmploymentRowInput[];
  now?: Date;
}

export interface BuildAdminAnalyticsResult {
  filters: AdminAnalyticsFilters;
  minSample: number;
  recruiterOptions: AdminFilterOption[];
  familyOptions: AdminFilterOption[];
  hasFunnelData: boolean;
  kpis: AdminFunnelKpis;
  funnel: AdminFunnelStepCounts | null;
  recruiterBreakdown: AdminRecruiterBreakdownRow[];
  familyBreakdown: AdminFamilyBreakdownRow[];
  timeInStage: StageDurationsResult;
  sourceAnalysis: BuildSourceAnalysisResult;
  heatmap: BuildRecruiterFamilyHeatmapResult;
}

function firstParam(raw?: string | string[] | null): string | null {
  if (Array.isArray(raw)) {
    return raw[0] ?? null;
  }
  return raw ?? null;
}

function isValidPreset(value: string | null): value is DateRangePreset {
  return value !== null && (ADMIN_ANALYTICS_PRESETS as readonly string[]).includes(value);
}

function isValidTab(value: string | null): value is AdminAnalyticsTab {
  return value !== null && (ADMIN_ANALYTICS_TABS as readonly string[]).includes(value);
}

/** Formats a UTC Date as YYYY-MM-DD in Africa/Cairo. */
export function formatCairoDateString(date: Date | null): string | null {
  if (!date || Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Parses YYYY-MM-DD as start (00:00:00) or end (23:59:59.999) of that Cairo calendar day in UTC. */
export function parseCairoDateBoundUtc(
  dateString: string | null | undefined,
  bound: "start" | "end",
): Date | null {
  if (!dateString || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return null;
  }
  const suffix = bound === "start" ? "T00:00:00" : "T23:59:59.999";
  const parsed = fromZonedTime(`${dateString}${suffix}`, APP_TIMEZONE);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toCairoEndOfDayUtc(input: Date): Date {
  const zoned = toZonedTime(input, APP_TIMEZONE);
  return fromZonedTime(endOfDay(zoned), APP_TIMEZONE);
}

/** Computes Cairo YYYY-MM-DD bounds for a given DateRangePreset. */
export function resolveCairoPresetDateStrings(
  preset: Exclude<DateRangePreset, "custom">,
  now: Date = new Date(),
): { fromDateStr: string | null; toDateStr: string | null } {
  switch (preset) {
    case "today": {
      const str = formatCairoDateString(toCairoStartOfDayUtc(now));
      return { fromDateStr: str, toDateStr: str };
    }
    case "this_week":
      return {
        fromDateStr: formatCairoDateString(getCairoWeekStart(now)),
        toDateStr: formatCairoDateString(toCairoEndOfDayUtc(now)),
      };
    case "this_month":
      return {
        fromDateStr: formatCairoDateString(getCairoMonthStart(now)),
        toDateStr: formatCairoDateString(toCairoEndOfDayUtc(now)),
      };
    case "last_month": {
      const thisMonthStart = getCairoMonthStart(now);
      const lastMonthEnd = new Date(thisMonthStart.getTime() - 1);
      return {
        fromDateStr: formatCairoDateString(getCairoMonthStart(lastMonthEnd)),
        toDateStr: formatCairoDateString(toCairoEndOfDayUtc(lastMonthEnd)),
      };
    }
    case "all_time":
      return { fromDateStr: null, toDateStr: null };
  }
}

/**
 * Parses URL searchParams into validated Africa/Cairo analytics filters.
 */
export function parseAdminAnalyticsFilters(
  rawParams: AdminAnalyticsRawSearchParams,
  options: ParseAdminAnalyticsFiltersOptions = {},
): AdminAnalyticsFilters {
  const { validRecruiterIds, validFamilyIds, now = new Date() } = options;

  const rawPreset = firstParam(rawParams.preset);
  let preset: DateRangePreset = isValidPreset(rawPreset) ? rawPreset : "this_month";

  let fromDateStr: string | null = null;
  let toDateStr: string | null = null;

  if (preset === "custom") {
    const rawFrom = firstParam(rawParams.from);
    const rawTo = firstParam(rawParams.to);
    const parsedFrom = parseCairoDateBoundUtc(rawFrom, "start");
    const parsedTo = parseCairoDateBoundUtc(rawTo, "end");

    if (parsedFrom && parsedTo && parsedFrom.getTime() <= parsedTo.getTime()) {
      fromDateStr = rawFrom;
      toDateStr = rawTo;
    } else if (parsedFrom && !parsedTo && !rawTo) {
      fromDateStr = rawFrom;
      toDateStr = null;
    } else if (!parsedFrom && parsedTo && !rawFrom) {
      fromDateStr = null;
      toDateStr = rawTo;
    } else {
      preset = "this_month";
      const fallback = resolveCairoPresetDateStrings("this_month", now);
      fromDateStr = fallback.fromDateStr;
      toDateStr = fallback.toDateStr;
    }
  } else {
    const bounds = resolveCairoPresetDateStrings(preset, now);
    fromDateStr = bounds.fromDateStr;
    toDateStr = bounds.toDateStr;
  }

  const rawRecruiter = firstParam(rawParams.recruiter);
  let recruiterId = "all";
  if (rawRecruiter && rawRecruiter !== "all" && UUID_REGEX.test(rawRecruiter)) {
    if (!validRecruiterIds || validRecruiterIds.has(rawRecruiter)) {
      recruiterId = rawRecruiter;
    }
  }

  const rawFamily = firstParam(rawParams.family);
  let familyId = "all";
  if (rawFamily && rawFamily !== "all" && UUID_REGEX.test(rawFamily)) {
    if (!validFamilyIds || validFamilyIds.has(rawFamily)) {
      familyId = rawFamily;
    }
  }

  const rawTab = firstParam(rawParams.tab);
  const tab: AdminAnalyticsTab = isValidTab(rawTab) ? rawTab : "funnel";

  return {
    preset,
    fromDateStr,
    toDateStr,
    recruiterId,
    familyId,
    tab,
  };
}

/**
 * Builds the `/admin/analytics?...` URL for the given filter state.
 */
export function buildAdminAnalyticsHref(filters: Partial<AdminAnalyticsFilters>): string {
  const params = new URLSearchParams();
  const preset = filters.preset ?? "this_month";

  params.set("preset", preset);
  if (preset === "custom") {
    if (filters.fromDateStr) {
      params.set("from", filters.fromDateStr);
    }
    if (filters.toDateStr) {
      params.set("to", filters.toDateStr);
    }
  }
  if (filters.recruiterId && filters.recruiterId !== "all") {
    params.set("recruiter", filters.recruiterId);
  }
  if (filters.familyId && filters.familyId !== "all") {
    params.set("family", filters.familyId);
  }
  if (filters.tab && filters.tab !== "funnel") {
    params.set("tab", filters.tab);
  }

  const query = params.toString();
  return query ? `/admin/analytics?${query}` : "/admin/analytics";
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function computeMedian(sortedValues: readonly number[]): number {
  const count = sortedValues.length;
  if (count === 0) {
    return 0;
  }
  const mid = Math.floor(count / 2);
  if (count % 2 === 1) {
    return sortedValues[mid] ?? 0;
  }
  const left = sortedValues[mid - 1] ?? 0;
  const right = sortedValues[mid] ?? 0;
  return (left + right) / 2;
}

/**
 * Pure helper computing average and median days per stage from `candidate_events`
 * transitions (`occurred_at` deltas between consecutive stages for the filtered
 * candidates/period) and identifying the slowest bottleneck stage.
 */
export function computeStageDurations(
  events: readonly AdminAnalyticsEventInput[],
  filters: ComputeStageDurationsFilters = {},
): StageDurationsResult {
  const {
    fromDateStr = null,
    toDateStr = null,
    recruiterId = "all",
    familyId = "all",
    candidatesById,
  } = filters;

  const fromMs = parseCairoDateBoundUtc(fromDateStr, "start")?.getTime() ?? null;
  const toMs = parseCairoDateBoundUtc(toDateStr, "end")?.getTime() ?? null;

  const eventsByCandidate = new Map<string, AdminAnalyticsEventInput[]>();
  for (const event of events) {
    if (!event.candidate_id) {
      continue;
    }
    const existing = eventsByCandidate.get(event.candidate_id);
    if (existing) {
      existing.push(event);
    } else {
      eventsByCandidate.set(event.candidate_id, [event]);
    }
  }

  const durationsByStage = new Map<CandidateStage, number[]>();

  for (const [candidateId, candidateEvents] of eventsByCandidate.entries()) {
    const candidateMeta = candidatesById?.get(candidateId);
    const ownerId =
      candidateMeta?.owner_id ??
      candidateEvents.find((item) => item.owner_id)?.owner_id ??
      null;
    const candidateFamilyId =
      candidateMeta?.family_id ??
      candidateEvents.find((item) => item.family_id)?.family_id ??
      null;

    if (recruiterId !== "all" && ownerId !== recruiterId) {
      continue;
    }
    if (familyId !== "all" && candidateFamilyId !== familyId) {
      continue;
    }

    const validSorted = candidateEvents
      .map((event) => ({
        event,
        timestampMs: Date.parse(event.occurred_at),
      }))
      .filter((item) => Number.isFinite(item.timestampMs))
      .sort((a, b) => {
        if (a.timestampMs !== b.timestampMs) {
          return a.timestampMs - b.timestampMs;
        }
        if (a.event.event_type === b.event.event_type) {
          return 0;
        }
        return a.event.event_type === "registered" ? -1 : 1;
      });

    for (let index = 1; index < validSorted.length; index += 1) {
      const prev = validSorted[index - 1];
      const curr = validSorted[index];
      if (!prev || !curr) {
        continue;
      }

      if (curr.event.event_type === "registered") {
        continue;
      }

      const stage = curr.event.from_stage ?? prev.event.to_stage;
      if (!stage || stage === curr.event.to_stage) {
        continue;
      }

      if (fromMs !== null && curr.timestampMs < fromMs) {
        continue;
      }
      if (toMs !== null && curr.timestampMs > toMs) {
        continue;
      }

      const deltaDays = Math.max(0, (curr.timestampMs - prev.timestampMs) / MS_PER_DAY);
      const bucket = durationsByStage.get(stage);
      if (bucket) {
        bucket.push(deltaDays);
      } else {
        durationsByStage.set(stage, [deltaDays]);
      }
    }
  }

  const stages: StageDurationItem[] = [];
  let totalTransitions = 0;

  for (const stage of CANDIDATE_STAGES) {
    const rawDurations = durationsByStage.get(stage);
    if (!rawDurations || rawDurations.length === 0) {
      continue;
    }

    const sorted = [...rawDurations].sort((a, b) => a - b);
    const sum = sorted.reduce((acc, value) => acc + value, 0);
    const avgDays = roundToOneDecimal(sum / sorted.length);
    const medianDays = roundToOneDecimal(computeMedian(sorted));
    const minDays = roundToOneDecimal(sorted[0] ?? 0);
    const maxDays = roundToOneDecimal(sorted[sorted.length - 1] ?? 0);

    totalTransitions += sorted.length;
    stages.push({
      stage,
      sampleCount: sorted.length,
      avgDays,
      medianDays,
      minDays,
      maxDays,
      isBottleneck: false,
    });
  }

  if (stages.length === 0) {
    return {
      stages: [],
      bottleneckStage: null,
      maxAvgDays: 0,
      totalTransitions: 0,
    };
  }

  let bottleneckIndex = 0;
  for (let index = 1; index < stages.length; index += 1) {
    const candidate = stages[index];
    const current = stages[bottleneckIndex];
    if (!candidate || !current) {
      continue;
    }
    if (
      candidate.avgDays > current.avgDays ||
      (candidate.avgDays === current.avgDays && candidate.medianDays > current.medianDays) ||
      (candidate.avgDays === current.avgDays &&
        candidate.medianDays === current.medianDays &&
        candidate.sampleCount > current.sampleCount)
    ) {
      bottleneckIndex = index;
    }
  }

  const bottleneckItem = stages[bottleneckIndex];
  if (bottleneckItem) {
    bottleneckItem.isBottleneck = true;
  }

  return {
    stages,
    bottleneckStage: bottleneckItem?.stage ?? null,
    maxAvgDays: bottleneckItem?.avgDays ?? 0,
    totalTransitions,
  };
}

function toRateSummary(
  numerator: number,
  denominator: number,
  rawRatePct: number | null,
): AdminRateSummary {
  return {
    ratePct: rawRatePct !== null && Number.isFinite(rawRatePct) ? Math.round(rawRatePct) : 0,
    numerator,
    denominator,
  };
}

function splitFunnelRowsByTrack(rows: readonly RecruiterFunnelRowInput[]): {
  bulk: FunnelCounts;
  single: FunnelCounts;
} {
  const bulkRows = rows.filter((row) => row.volume_type === "bulk");
  const singleRows = rows.filter((row) => row.volume_type === "single");
  return {
    bulk: aggregateFunnelCounts(bulkRows),
    single: aggregateFunnelCounts(singleRows),
  };
}

function countDistinctActiveMonths(rows: readonly RecruiterFunnelRowInput[]): number {
  const activeMonths = new Set<string>();
  for (const row of rows) {
    const monthKey = normalizeMonthKey(row.period_date);
    if (!monthKey) {
      continue;
    }
    if (hasFunnelActivity(aggregateFunnelCounts([row]))) {
      activeMonths.add(monthKey);
    }
  }
  return Math.max(activeMonths.size, 1);
}

function resolveRecruiterBehaviorScoreForRange(
  ratings: readonly BehaviorRatingServerRow[],
  recruiterId: string,
  fromDateStr: string | null,
  toDateStr: string | null,
): number | null {
  const fromMonthKey = fromDateStr ? `${fromDateStr.slice(0, 7)}-01` : null;
  const toMonthKey = toDateStr ? `${toDateStr.slice(0, 7)}-01` : null;

  const matching = ratings.filter((rating) => {
    if (rating.recruiter_id !== recruiterId || !Number.isFinite(rating.score)) {
      return false;
    }
    const monthKey = normalizeMonthKey(rating.month);
    if (!monthKey) {
      return false;
    }
    if (fromMonthKey && monthKey < fromMonthKey) {
      return false;
    }
    if (toMonthKey && monthKey > toMonthKey) {
      return false;
    }
    return true;
  });

  if (matching.length === 0) {
    return null;
  }

  const sum = matching.reduce((acc, item) => acc + item.score, 0);
  return Math.round(sum / matching.length);
}

/**
 * Normalizes a Supabase `v_candidates_safe` row with joined `jobs(family_id)`
 * into a flat phone-free candidate metadata shape.
 */
export function normalizeSafeCandidateRow(row: {
  id: string;
  owner_id: string;
  job_id: string;
  request_id: string;
  source_id?: string | null;
  created_at?: string | null;
  stage?: CandidateStage | null;
  jobs?: { family_id: string } | { family_id: string }[] | null;
}): AdminSafeCandidateInput {
  const joinedJob = Array.isArray(row.jobs) ? (row.jobs[0] ?? null) : (row.jobs ?? null);
  return {
    id: row.id,
    owner_id: row.owner_id,
    job_id: row.job_id,
    request_id: row.request_id,
    family_id: joinedJob?.family_id ?? null,
    source_id: row.source_id ?? null,
    created_at: row.created_at ?? null,
    stage: row.stage ?? null,
  };
}

function isTimestampInCairoRange(
  iso: string | null | undefined,
  fromMs: number | null,
  toMs: number | null,
): boolean {
  if (!iso) {
    return false;
  }
  const timestampMs = Date.parse(iso);
  if (!Number.isFinite(timestampMs)) {
    return false;
  }
  if (fromMs !== null && timestampMs < fromMs) {
    return false;
  }
  if (toMs !== null && timestampMs > toMs) {
    return false;
  }
  return true;
}

/**
 * Computes source/platform acquisition volume, interview show rate, and 30-day
 * retention metrics for the selected date range, recruiter, and job family filters.
 */
export function buildSourceAnalysis(input: BuildSourceAnalysisInput): BuildSourceAnalysisResult {
  const {
    sources,
    candidates,
    events = [],
    employments = [],
    filters,
    minSample = 5,
    now = new Date(),
  } = input;

  const fromMs = parseCairoDateBoundUtc(filters.fromDateStr, "start")?.getTime() ?? null;
  const toMs = parseCairoDateBoundUtc(filters.toDateStr, "end")?.getTime() ?? null;
  const nowMs = now.getTime();

  const filteredCandidatesById = new Map<string, AdminSafeCandidateInput>();
  for (const candidate of candidates) {
    if (filters.recruiterId !== "all" && candidate.owner_id !== filters.recruiterId) {
      continue;
    }
    if (filters.familyId !== "all" && candidate.family_id !== filters.familyId) {
      continue;
    }
    if (!candidate.source_id) {
      continue;
    }
    filteredCandidatesById.set(candidate.id, candidate);
  }

  interface SourceAccumulator {
    source: AdminSourceRowInput;
    registeredCandidates: Set<string>;
    scheduledCount: number;
    attendedCount: number;
    workStartedCandidates: Set<string>;
    maturedCandidates: Set<string>;
    retainedCandidates: Set<string>;
  }

  const accBySource = new Map<string, SourceAccumulator>();
  for (const source of sources) {
    accBySource.set(source.id, {
      source,
      registeredCandidates: new Set<string>(),
      scheduledCount: 0,
      attendedCount: 0,
      workStartedCandidates: new Set<string>(),
      maturedCandidates: new Set<string>(),
      retainedCandidates: new Set<string>(),
    });
  }

  const employmentsByCandidateId = new Map<string, AdminEmploymentRowInput>();
  for (const employment of employments) {
    employmentsByCandidateId.set(employment.candidate_id, employment);
  }

  const candidatesWithRegisteredEvent = new Set<string>();

  for (const event of events) {
    const candidate = filteredCandidatesById.get(event.candidate_id);
    if (!candidate || !candidate.source_id) {
      continue;
    }
    const acc = accBySource.get(candidate.source_id);
    if (!acc) {
      continue;
    }

    if (event.event_type === "registered") {
      candidatesWithRegisteredEvent.add(candidate.id);
      if (isTimestampInCairoRange(event.occurred_at, fromMs, toMs)) {
        acc.registeredCandidates.add(candidate.id);
      }
    }

    if (!isTimestampInCairoRange(event.occurred_at, fromMs, toMs)) {
      continue;
    }

    if (event.to_stage === "interview_scheduled") {
      acc.scheduledCount += 1;
    } else if (event.to_stage === "interview_attended") {
      acc.attendedCount += 1;
    } else if (event.to_stage === "working") {
      acc.workStartedCandidates.add(candidate.id);
    } else if (
      !employmentsByCandidateId.has(candidate.id) &&
      (event.to_stage === "retained_30d" || event.to_stage === "left_before_30d")
    ) {
      acc.maturedCandidates.add(candidate.id);
      if (event.to_stage === "retained_30d") {
        acc.retainedCandidates.add(candidate.id);
      }
    }
  }

  // Fallback for candidates whose registration timestamp comes from `created_at` without a registered event
  for (const candidate of filteredCandidatesById.values()) {
    if (candidatesWithRegisteredEvent.has(candidate.id) || !candidate.source_id) {
      continue;
    }
    const acc = accBySource.get(candidate.source_id);
    if (!acc) {
      continue;
    }
    if (isTimestampInCairoRange(candidate.created_at, fromMs, toMs)) {
      acc.registeredCandidates.add(candidate.id);
    }
  }

  for (const employment of employments) {
    const candidate = filteredCandidatesById.get(employment.candidate_id);
    if (!candidate || !candidate.source_id) {
      continue;
    }
    const acc = accBySource.get(candidate.source_id);
    if (!acc) {
      continue;
    }

    if (
      employment.work_started_at &&
      isTimestampInCairoRange(employment.work_started_at, fromMs, toMs)
    ) {
      acc.workStartedCandidates.add(candidate.id);
    }

    const dueMs = employment.retention_due_at ? Date.parse(employment.retention_due_at) : Number.NaN;
    const isMatured =
      Boolean(employment.work_started_at) &&
      (employment.retention_status === "retained" ||
        employment.retention_status === "left" ||
        (Number.isFinite(dueMs) && dueMs <= nowMs));

    if (isMatured) {
      const maturedAt = employment.retention_due_at ?? employment.work_started_at;
      if (isTimestampInCairoRange(maturedAt, fromMs, toMs)) {
        acc.maturedCandidates.add(candidate.id);
        if (employment.retention_status === "retained") {
          acc.retainedCandidates.add(candidate.id);
        }
      }
    }
  }

  let totalRegistered = 0;
  for (const acc of accBySource.values()) {
    totalRegistered += acc.registeredCandidates.size;
  }

  const rows: AdminSourceAnalysisRow[] = [];
  for (const acc of accBySource.values()) {
    const registeredCount = acc.registeredCandidates.size;
    const scheduledCount = acc.scheduledCount;
    const attendedCount = acc.attendedCount;
    const workStartedCount = acc.workStartedCandidates.size;
    const maturedCount = acc.maturedCandidates.size;
    const retainedCount = acc.retainedCandidates.size;

    const hasActivity =
      registeredCount > 0 ||
      scheduledCount > 0 ||
      attendedCount > 0 ||
      workStartedCount > 0 ||
      maturedCount > 0;

    if (!hasActivity) {
      continue;
    }

    const sharePct = totalRegistered > 0 ? Math.round((registeredCount / totalRegistered) * 100) : 0;
    const showRaw =
      scheduledCount > 0 ? Math.min(100, (attendedCount / scheduledCount) * 100) : null;
    const retentionRaw =
      maturedCount > 0 ? Math.min(100, (retainedCount / maturedCount) * 100) : null;

    rows.push({
      sourceId: acc.source.id,
      nameAr: acc.source.name_ar,
      nameEn: acc.source.name_en,
      isActive: acc.source.is_active,
      registeredCount,
      sharePct,
      scheduledCount,
      attendedCount,
      showRate: toRateSummary(attendedCount, scheduledCount, showRaw),
      workStartedCount,
      maturedCount,
      retainedCount,
      retentionRate: toRateSummary(retainedCount, maturedCount, retentionRaw),
      hasSufficientRetentionSample: maturedCount >= minSample,
      retentionPending: workStartedCount > 0 && maturedCount === 0,
    });
  }

  rows.sort((a, b) => {
    if (b.registeredCount !== a.registeredCount) {
      return b.registeredCount - a.registeredCount;
    }
    if (b.retainedCount !== a.retainedCount) {
      return b.retainedCount - a.retainedCount;
    }
    if (b.attendedCount !== a.attendedCount) {
      return b.attendedCount - a.attendedCount;
    }
    return a.nameAr.localeCompare(b.nameAr, "ar");
  });

  const topVolumeSource = rows[0] ?? null;

  const maturedSources = rows.filter((row) => row.maturedCount > 0);
  maturedSources.sort((a, b) => {
    if (a.hasSufficientRetentionSample !== b.hasSufficientRetentionSample) {
      return a.hasSufficientRetentionSample ? -1 : 1;
    }
    if (b.retentionRate.ratePct !== a.retentionRate.ratePct) {
      return b.retentionRate.ratePct - a.retentionRate.ratePct;
    }
    if (b.retainedCount !== a.retainedCount) {
      return b.retainedCount - a.retainedCount;
    }
    if (b.maturedCount !== a.maturedCount) {
      return b.maturedCount - a.maturedCount;
    }
    return a.nameAr.localeCompare(b.nameAr, "ar");
  });

  const bestRetentionSource = maturedSources[0] ?? null;

  return {
    sources: rows,
    totalRegistered,
    topVolumeSource,
    bestRetentionSource,
  };
}

/**
 * Maps a numeric 0–100 score to its matching `HEATMAP_SCALE.steps` entry.
 */
export function matchHeatmapScaleStep(score: number): HeatmapStep | null {
  if (!Number.isFinite(score)) {
    return null;
  }
  const rounded = Math.min(100, Math.max(0, Math.round(score)));
  return (
    HEATMAP_SCALE.steps.find((step) => rounded >= step.minScore && rounded <= step.maxScore) ??
    null
  );
}

/**
 * Builds the Recruiters × Job Families performance heatmap matrix using
 * `computeRecruiterScore` (combining `scoreTrackFunnel` for bulk & single tracks)
 * and `HEATMAP_SCALE`, marking cells below `config.minSample` as insufficient data.
 */
export function buildRecruiterFamilyHeatmap(
  input: BuildRecruiterFamilyHeatmapInput,
): BuildRecruiterFamilyHeatmapResult {
  const {
    funnelRows,
    profiles,
    jobFamilies,
    behaviorRatings = [],
    config,
    filters,
  } = input;

  const activeRecruiters = profiles
    .filter((profile) => profile.role === "recruiter" && profile.is_active)
    .filter((profile) => filters.recruiterId === "all" || profile.id === filters.recruiterId)
    .sort((a, b) => a.display_name.localeCompare(b.display_name, "ar"));

  const columns: RecruiterFamilyHeatmapColumn[] = [...jobFamilies]
    .sort((a, b) => a.sort_order - b.sort_order)
    .filter((family) => filters.familyId === "all" || family.id === filters.familyId)
    .map((family) => ({
      familyId: family.id,
      nameAr: family.name_ar,
      nameEn: family.name_en,
      sortOrder: family.sort_order,
    }));

  const rowsByCellKey = new Map<string, RecruiterFunnelRowInput[]>();
  for (const row of funnelRows) {
    if (!row.recruiter_id || !row.family_id) {
      continue;
    }
    if (filters.fromDateStr && (!row.period_date || row.period_date < filters.fromDateStr)) {
      continue;
    }
    if (filters.toDateStr && (!row.period_date || row.period_date > filters.toDateStr)) {
      continue;
    }
    if (filters.recruiterId !== "all" && row.recruiter_id !== filters.recruiterId) {
      continue;
    }
    if (filters.familyId !== "all" && row.family_id !== filters.familyId) {
      continue;
    }
    const key = `${row.recruiter_id}:${row.family_id}`;
    const bucket = rowsByCellKey.get(key);
    if (bucket) {
      bucket.push(row);
    } else {
      rowsByCellKey.set(key, [row]);
    }
  }

  let hasAnyActivity = false;

  const rows: RecruiterFamilyHeatmapRow[] = activeRecruiters.map((recruiter) => {
    const behaviorScore = resolveRecruiterBehaviorScoreForRange(
      behaviorRatings,
      recruiter.id,
      filters.fromDateStr,
      filters.toDateStr,
    );

    const cells: RecruiterFamilyHeatmapCell[] = columns.map((column) => {
      const cellRows = rowsByCellKey.get(`${recruiter.id}:${column.familyId}`) ?? [];
      const { bulk, single } = splitFunnelRowsByTrack(cellRows);
      const periodMonths = cellRows.length > 0 ? countDistinctActiveMonths(cellRows) : 1;

      const scoreResult = computeRecruiterScore({
        bulkCounts: bulk,
        singleCounts: single,
        behaviorScore,
        config,
        periodMonths,
      });

      if (hasFunnelActivity(scoreResult.totalCounts)) {
        hasAnyActivity = true;
      }

      const insufficientData =
        !scoreResult.hasSufficientSample || scoreResult.score === null;
      const scaleStep =
        !insufficientData && scoreResult.score !== null
          ? matchHeatmapScaleStep(scoreResult.score)
          : null;

      return {
        recruiterId: recruiter.id,
        familyId: column.familyId,
        score: scoreResult.score,
        sampleCount: scoreResult.sampleCount,
        hasSufficientSample: scoreResult.hasSufficientSample,
        isProvisional: scoreResult.isProvisional,
        insufficientData,
        scaleStep,
      };
    });

    return {
      recruiterId: recruiter.id,
      displayName: recruiter.display_name,
      cells,
    };
  });

  return {
    minSample: config.minSample,
    rows,
    columns,
    hasAnyActivity,
  };
}

/**
 * Builds the complete Admin & Viewer analytics dataset (KPIs, FunnelChart,
 * recruiter breakdown, job family breakdown with min-sample flags, and
 * time-in-stage durations) strictly from phone-free aggregate/safe inputs.
 */
export function buildAdminAnalyticsData(
  input: BuildAdminAnalyticsInput,
): BuildAdminAnalyticsResult {
  const {
    funnelRows,
    profiles,
    jobFamilies,
    behaviorRatings = [],
    config,
    filters,
    events = [],
    candidates = [],
    sources = [],
    employments = [],
    now,
  } = input;

  const profileById = new Map<string, AdminProfileRowInput>();
  for (const profile of profiles) {
    profileById.set(profile.id, profile);
  }

  const recruiterOptions: AdminFilterOption[] = profiles
    .filter((profile) => profile.role === "recruiter" && profile.is_active)
    .map((profile) => ({
      id: profile.id,
      label: profile.display_name,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, "ar"));

  const sortedFamilies = [...jobFamilies].sort((a, b) => a.sort_order - b.sort_order);
  const familyById = new Map<string, JobFamilyRowInput>();
  for (const family of sortedFamilies) {
    familyById.set(family.id, family);
  }

  const familyOptions: AdminFilterOption[] = sortedFamilies.map((family) => ({
    id: family.id,
    label: family.name_ar,
    labelEn: family.name_en,
  }));

  const filteredFunnelRows = funnelRows.filter((row) => {
    if (filters.fromDateStr && (!row.period_date || row.period_date < filters.fromDateStr)) {
      return false;
    }
    if (filters.toDateStr && (!row.period_date || row.period_date > filters.toDateStr)) {
      return false;
    }
    if (filters.recruiterId !== "all" && row.recruiter_id !== filters.recruiterId) {
      return false;
    }
    if (filters.familyId !== "all" && row.family_id !== filters.familyId) {
      return false;
    }
    return true;
  });

  const totalCounts = aggregateFunnelCounts(filteredFunnelRows);
  const hasFunnelData = hasFunnelActivity(totalCounts);

  const reachMetric = computeReachRateMetric(totalCounts);
  const showMetric = computeShowRateMetric(totalCounts);
  const contractsMetric = computeContractsMetric(totalCounts);
  const retentionMetric = computeRetentionMetric(totalCounts);

  const kpis: AdminFunnelKpis = {
    registeredCount: totalCounts.registered_count,
    callsCount: totalCounts.calls_count,
    reachRate: toRateSummary(
      reachMetric.numerator,
      reachMetric.denominator,
      reachMetric.rawRatePct,
    ),
    showRate: toRateSummary(
      showMetric.numerator,
      showMetric.denominator,
      showMetric.rawRatePct,
    ),
    contractRate: toRateSummary(
      contractsMetric.numerator,
      contractsMetric.denominator,
      contractsMetric.rawRatePct,
    ),
    retentionRate: toRateSummary(
      retentionMetric.numerator,
      retentionMetric.denominator,
      retentionMetric.rawRatePct,
    ),
    retentionPending: retentionMetric.retentionPending,
  };

  const funnel: AdminFunnelStepCounts | null = hasFunnelData
    ? {
        registered: totalCounts.registered_count,
        interview_scheduled: totalCounts.interviews_scheduled_count,
        interview_attended: totalCounts.interviews_attended_count,
        accepted: totalCounts.accepted_count,
        contract_signed: totalCounts.contracts_signed_count,
        working: totalCounts.work_started_count,
        retained_30d: totalCounts.retained_30d_count,
      }
    : null;

  // Recruiter breakdown
  const rowsByRecruiter = new Map<string, RecruiterFunnelRowInput[]>();
  for (const row of filteredFunnelRows) {
    if (!row.recruiter_id) {
      continue;
    }
    const bucket = rowsByRecruiter.get(row.recruiter_id);
    if (bucket) {
      bucket.push(row);
    } else {
      rowsByRecruiter.set(row.recruiter_id, [row]);
    }
  }

  const recruiterBreakdown: AdminRecruiterBreakdownRow[] = [];
  for (const [recruiterId, rows] of rowsByRecruiter.entries()) {
    const recruiterProfile = profileById.get(recruiterId);
    if (recruiterProfile && recruiterProfile.role !== "recruiter") {
      continue;
    }

    const counts = aggregateFunnelCounts(rows);
    if (!hasFunnelActivity(counts)) {
      continue;
    }

    const { bulk, single } = splitFunnelRowsByTrack(rows);
    const periodMonths = countDistinctActiveMonths(rows);
    const behaviorScore = resolveRecruiterBehaviorScoreForRange(
      behaviorRatings,
      recruiterId,
      filters.fromDateStr,
      filters.toDateStr,
    );

    const scoreResult = computeRecruiterScore({
      bulkCounts: bulk,
      singleCounts: single,
      behaviorScore,
      config,
      periodMonths,
    });

    const recruiterReach = computeReachRateMetric(counts);
    const recruiterShow = computeShowRateMetric(counts);

    recruiterBreakdown.push({
      recruiterId,
      displayName: profileById.get(recruiterId)?.display_name ?? recruiterId,
      score: scoreResult.score,
      isProvisional: scoreResult.isProvisional,
      hasSufficientSample: scoreResult.hasSufficientSample,
      sampleCount: scoreResult.sampleCount,
      minSample: scoreResult.minSample,
      registeredCount: counts.registered_count,
      callsCount: counts.calls_count,
      answeredCallsCount: counts.answered_calls_count,
      interviewsScheduledCount: counts.interviews_scheduled_count,
      interviewsAttendedCount: counts.interviews_attended_count,
      contractsSignedCount: counts.contracts_signed_count,
      retained30dCount: counts.retained_30d_count,
      retentionMaturedCount: counts.retention_matured_count,
      reachRate: toRateSummary(
        recruiterReach.numerator,
        recruiterReach.denominator,
        recruiterReach.rawRatePct,
      ),
      showRate: toRateSummary(
        recruiterShow.numerator,
        recruiterShow.denominator,
        recruiterShow.rawRatePct,
      ),
    });
  }

  recruiterBreakdown.sort((a, b) => {
    if (a.hasSufficientSample !== b.hasSufficientSample) {
      return a.hasSufficientSample ? -1 : 1;
    }
    const scoreDiff = (b.score ?? -1) - (a.score ?? -1);
    if (scoreDiff !== 0) {
      return scoreDiff;
    }
    if (b.contractsSignedCount !== a.contractsSignedCount) {
      return b.contractsSignedCount - a.contractsSignedCount;
    }
    if (b.registeredCount !== a.registeredCount) {
      return b.registeredCount - a.registeredCount;
    }
    return a.displayName.localeCompare(b.displayName, "ar");
  });

  // Job family breakdown
  const rowsByFamily = new Map<string, RecruiterFunnelRowInput[]>();
  for (const row of filteredFunnelRows) {
    if (!row.family_id) {
      continue;
    }
    const bucket = rowsByFamily.get(row.family_id);
    if (bucket) {
      bucket.push(row);
    } else {
      rowsByFamily.set(row.family_id, [row]);
    }
  }

  const familyBreakdown: AdminFamilyBreakdownRow[] = [];
  for (const [familyId, rows] of rowsByFamily.entries()) {
    const familyInfo = familyById.get(familyId);
    if (!familyInfo) {
      continue;
    }

    const counts = aggregateFunnelCounts(rows);
    if (!hasFunnelActivity(counts)) {
      continue;
    }

    const familyReach = computeReachRateMetric(counts);
    const familyShow = computeShowRateMetric(counts);
    const familyContract = computeContractsMetric(counts);
    const familyRetention = computeRetentionMetric(counts);

    familyBreakdown.push({
      familyId,
      nameAr: familyInfo.name_ar,
      nameEn: familyInfo.name_en,
      sampleCount: counts.registered_count,
      minSample: config.minSample,
      hasSufficientSample: counts.registered_count >= config.minSample,
      registeredCount: counts.registered_count,
      reachRate: toRateSummary(
        familyReach.numerator,
        familyReach.denominator,
        familyReach.rawRatePct,
      ),
      showRate: toRateSummary(
        familyShow.numerator,
        familyShow.denominator,
        familyShow.rawRatePct,
      ),
      contractRate: toRateSummary(
        familyContract.numerator,
        familyContract.denominator,
        familyContract.rawRatePct,
      ),
      retentionRate: toRateSummary(
        familyRetention.numerator,
        familyRetention.denominator,
        familyRetention.rawRatePct,
      ),
    });
  }

  familyBreakdown.sort((a, b) => {
    const orderA = familyById.get(a.familyId)?.sort_order ?? Number.MAX_SAFE_INTEGER;
    const orderB = familyById.get(b.familyId)?.sort_order ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) {
      return orderA - orderB;
    }
    return b.registeredCount - a.registeredCount;
  });

  // Time in stage breakdown
  const candidatesById = new Map<string, Pick<AdminSafeCandidateInput, "owner_id" | "family_id">>();
  for (const candidate of candidates) {
    candidatesById.set(candidate.id, {
      owner_id: candidate.owner_id,
      family_id: candidate.family_id,
    });
  }

  const timeInStage = computeStageDurations(events, {
    fromDateStr: filters.fromDateStr,
    toDateStr: filters.toDateStr,
    recruiterId: filters.recruiterId,
    familyId: filters.familyId,
    candidatesById,
  });

  const sourceAnalysis = buildSourceAnalysis({
    sources,
    candidates,
    events,
    employments,
    filters,
    minSample: config.minSample,
    now,
  });

  const heatmap = buildRecruiterFamilyHeatmap({
    funnelRows,
    profiles,
    jobFamilies,
    behaviorRatings,
    config,
    filters,
  });

  return {
    filters,
    minSample: config.minSample,
    recruiterOptions,
    familyOptions,
    hasFunnelData,
    kpis,
    funnel,
    recruiterBreakdown,
    familyBreakdown,
    timeInStage,
    sourceAnalysis,
    heatmap,
  };
}

export type CandidateEventQueryRow = Pick<
  Database["public"]["Tables"]["candidate_events"]["Row"],
  "candidate_id" | "event_type" | "from_stage" | "to_stage" | "occurred_at"
>;
