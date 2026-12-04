import { formatInTimeZone } from "date-fns-tz";
import { APP_TIMEZONE, getCairoMonthStart, type DateLocale } from "@/lib/dates";
import type { UserRole } from "@/lib/permissions";
import {
  aggregateFunnelCounts,
  computeContractsMetric,
  computeReachRateMetric,
  computeRecruiterScore,
  computeRetentionMetric,
  computeShowRateMetric,
  getBadgesForRecruiter,
  hasFunnelActivity,
  type FunnelCounts,
  type MonthlyBadgeAward,
  type ScoringConfig,
} from "@/lib/scoring";
import type { Database } from "@/types/database.types";
import {
  buildLeaderboardData,
  normalizeMonthKey,
  resolveLeaderboardMonthKeys,
  type BehaviorRatingServerRow,
  type LeaderboardPeriod,
  type LeaderboardRowInput,
} from "./leaderboard-helpers";

export type RecruiterFunnelRowInput = Database["public"]["Views"]["v_recruiter_funnel"]["Row"];

export type JobFamilyRowInput = Pick<
  Database["public"]["Tables"]["job_families"]["Row"],
  "id" | "name_ar" | "name_en" | "sort_order"
>;

export type ProfileSummaryInput = Pick<
  Database["public"]["Tables"]["profiles"]["Row"],
  "id" | "username" | "display_name" | "role" | "avatar_url" | "is_active" | "created_at"
>;

export type BehaviorRatingDetailInput = Pick<
  Database["public"]["Tables"]["behavior_ratings"]["Row"],
  "month" | "score" | "note" | "created_at"
>;

export interface RecruiterQuickLink {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface ProfileKpiRate {
  ratePct: number;
  numerator: number;
  denominator: number;
}

export interface ProfileKpiSummary {
  callsCount: number;
  reachRate: ProfileKpiRate;
  interviewsAttendedCount: number;
  showRate: ProfileKpiRate;
  contractsSignedCount: number;
  contractRate: ProfileKpiRate;
  retained30dCount: number;
  retentionRate: ProfileKpiRate;
  retentionPending: boolean;
}

export interface ProfileFunnelStepCounts {
  registered: number;
  interview_scheduled: number;
  interview_attended: number;
  accepted: number;
  contract_signed: number;
  working: number;
  retained_30d: number;
}

export interface ProfileTrendMonth {
  monthKey: string;
  score: number;
  hiresCount: number;
  hasActivity: boolean;
}

export interface ProfileJobFamilyScore {
  familyId: string;
  nameAr: string;
  nameEn: string;
  score: number | null;
  isProvisional: boolean;
  hasSufficientSample: boolean;
  sampleCount: number;
  minSample: number;
}

export interface ProfileBehaviorCard {
  monthKey: string;
  score: number;
  note: string | null;
  ratedAt: string;
}

export type ProfileRole = Database["public"]["Enums"]["user_role"];

export interface ProfileHeaderSummary {
  id: string;
  username: string;
  displayName: string;
  role: ProfileRole;
  avatarUrl: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface BuildRecruiterProfileInput {
  targetProfile: ProfileSummaryInput;
  funnelRows: readonly RecruiterFunnelRowInput[];
  jobFamilies: readonly JobFamilyRowInput[];
  targetBehaviorRatings: readonly BehaviorRatingDetailInput[];
  leaderboardRows: readonly LeaderboardRowInput[];
  teamBehaviorRatings?: readonly BehaviorRatingServerRow[];
  config: ScoringConfig;
  period: LeaderboardPeriod;
  currentUserId: string;
  currentUserRole: ProfileRole;
  now?: Date;
}

export interface BuildRecruiterProfileResult {
  profile: ProfileHeaderSummary;
  period: LeaderboardPeriod;
  overallScore: number | null;
  isProvisional: boolean;
  hasSufficientSample: boolean;
  sampleCount: number;
  minSample: number;
  behaviorCard: ProfileBehaviorCard | null;
  kpis: ProfileKpiSummary;
  funnel: ProfileFunnelStepCounts | null;
  trend: ProfileTrendMonth[];
  jobFamilies: ProfileJobFamilyScore[];
  badges: MonthlyBadgeAward[];
}

/**
 * Returns the last 6 Cairo calendar month keys (`YYYY-MM-01`) ordered chronologically.
 */
export function resolveLastSixCairoMonthKeys(now: Date = new Date()): string[] {
  const keys: string[] = [];
  let cursor = getCairoMonthStart(now);

  for (let index = 0; index < 6; index += 1) {
    keys.push(formatInTimeZone(cursor, APP_TIMEZONE, "yyyy-MM-01"));
    cursor = getCairoMonthStart(new Date(cursor.getTime() - 1));
  }

  return keys.reverse();
}

/**
 * Formats a `YYYY-MM-01` Cairo month key into a short localized month label in `Africa/Cairo`.
 */
export function formatCairoMonthLabel(monthKey: string, locale: DateLocale = "ar"): string {
  const match = /^\d{4}-\d{2}-\d{2}$/.test(monthKey);
  if (!match) {
    return monthKey;
  }

  const parsed = new Date(`${monthKey}T12:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    return monthKey;
  }

  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "ar-EG-u-nu-latn", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "short",
  }).format(parsed);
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

function countActiveFunnelMonths(rows: readonly RecruiterFunnelRowInput[]): number {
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

function findBehaviorRatingForMonth(
  ratings: readonly BehaviorRatingDetailInput[],
  monthKey: string,
): BehaviorRatingDetailInput | null {
  return ratings.find((rating) => normalizeMonthKey(rating.month) === monthKey) ?? null;
}

function computeAverageBehaviorRating(ratings: readonly BehaviorRatingDetailInput[]): number | null {
  const valid = ratings.filter((rating) => Number.isFinite(rating.score));
  if (valid.length === 0) {
    return null;
  }
  const sum = valid.reduce((acc, rating) => acc + rating.score, 0);
  return Math.round(sum / valid.length);
}

function toRateSummary(numerator: number, denominator: number, rawRatePct: number | null): ProfileKpiRate {
  return {
    ratePct: rawRatePct !== null && Number.isFinite(rawRatePct) ? Math.round(rawRatePct) : 0,
    numerator,
    denominator,
  };
}

/**
 * Builds all metrics, funnel counts, 6-month trend, strongest job families,
 * current-month behavior card, and monthly badges for a recruiter's profile page.
 */
export function buildRecruiterProfileData(
  input: BuildRecruiterProfileInput,
): BuildRecruiterProfileResult {
  const {
    targetProfile,
    funnelRows,
    jobFamilies,
    targetBehaviorRatings,
    leaderboardRows,
    teamBehaviorRatings = [],
    config,
    period,
    currentUserId,
    currentUserRole,
    now = new Date(),
  } = input;

  const monthKeys = resolveLeaderboardMonthKeys(now);
  const targetMonthKey =
    period === "this_month"
      ? monthKeys.thisMonthKey
      : period === "last_month"
        ? monthKeys.lastMonthKey
        : null;

  const recruiterFunnelRows = funnelRows.filter(
    (row) => row.recruiter_id === targetProfile.id,
  );

  const periodFunnelRows =
    targetMonthKey !== null
      ? recruiterFunnelRows.filter(
          (row) => normalizeMonthKey(row.period_date) === targetMonthKey,
        )
      : recruiterFunnelRows;

  const { bulk: periodBulkCounts, single: periodSingleCounts } =
    splitFunnelRowsByTrack(periodFunnelRows);
  const periodMonths =
    targetMonthKey !== null ? 1 : countActiveFunnelMonths(periodFunnelRows);

  const periodBehaviorScore =
    targetMonthKey !== null
      ? (findBehaviorRatingForMonth(targetBehaviorRatings, targetMonthKey)?.score ?? null)
      : computeAverageBehaviorRating(targetBehaviorRatings);

  const overallScoreResult = computeRecruiterScore({
    bulkCounts: periodBulkCounts,
    singleCounts: periodSingleCounts,
    behaviorScore: periodBehaviorScore,
    config,
    periodMonths,
  });

  const currentBehaviorRow = findBehaviorRatingForMonth(
    targetBehaviorRatings,
    monthKeys.thisMonthKey,
  );
  const behaviorCard: ProfileBehaviorCard | null = currentBehaviorRow
    ? {
        monthKey: monthKeys.thisMonthKey,
        score: currentBehaviorRow.score,
        note: currentBehaviorRow.note ?? null,
        ratedAt: currentBehaviorRow.created_at,
      }
    : null;

  const totalCounts = overallScoreResult.totalCounts;
  const reachMetric = computeReachRateMetric(totalCounts);
  const showMetric = computeShowRateMetric(totalCounts);
  const contractsMetric = computeContractsMetric(totalCounts);
  const retentionMetric = computeRetentionMetric(totalCounts);

  const kpis: ProfileKpiSummary = {
    callsCount: totalCounts.calls_count,
    reachRate: toRateSummary(
      reachMetric.numerator,
      reachMetric.denominator,
      reachMetric.rawRatePct,
    ),
    interviewsAttendedCount: totalCounts.interviews_attended_count,
    showRate: toRateSummary(
      showMetric.numerator,
      showMetric.denominator,
      showMetric.rawRatePct,
    ),
    contractsSignedCount: totalCounts.contracts_signed_count,
    contractRate: toRateSummary(
      contractsMetric.numerator,
      contractsMetric.denominator,
      contractsMetric.rawRatePct,
    ),
    retained30dCount: totalCounts.retained_30d_count,
    retentionRate: toRateSummary(
      retentionMetric.numerator,
      retentionMetric.denominator,
      retentionMetric.rawRatePct,
    ),
    retentionPending: retentionMetric.retentionPending,
  };

  const funnel: ProfileFunnelStepCounts | null = hasFunnelActivity(totalCounts)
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

  const lastSixMonthKeys = resolveLastSixCairoMonthKeys(now);
  const trendMonths = lastSixMonthKeys.map<ProfileTrendMonth>((monthKey) => {
    const monthRows = recruiterFunnelRows.filter(
      (row) => normalizeMonthKey(row.period_date) === monthKey,
    );
    const { bulk, single } = splitFunnelRowsByTrack(monthRows);
    const monthBehaviorScore =
      findBehaviorRatingForMonth(targetBehaviorRatings, monthKey)?.score ?? null;
    const monthScoreResult = computeRecruiterScore({
      bulkCounts: bulk,
      singleCounts: single,
      behaviorScore: monthBehaviorScore,
      config,
      periodMonths: 1,
    });

    return {
      monthKey,
      score: monthScoreResult.score ?? 0,
      hiresCount: monthScoreResult.totalCounts.contracts_signed_count,
      hasActivity: hasFunnelActivity(monthScoreResult.totalCounts),
    };
  });

  const trend = trendMonths.some((month) => month.hasActivity) ? trendMonths : [];

  const familyCatalog = new Map<string, JobFamilyRowInput>();
  for (const family of jobFamilies) {
    familyCatalog.set(family.id, family);
  }

  const rowsByFamily = new Map<string, RecruiterFunnelRowInput[]>();
  for (const row of periodFunnelRows) {
    if (!row.family_id) {
      continue;
    }
    const existing = rowsByFamily.get(row.family_id);
    if (existing) {
      existing.push(row);
    } else {
      rowsByFamily.set(row.family_id, [row]);
    }
  }

  const familyScores: ProfileJobFamilyScore[] = [];
  for (const [familyId, familyRows] of rowsByFamily.entries()) {
    const familyInfo = familyCatalog.get(familyId);
    if (!familyInfo) {
      continue;
    }

    const { bulk, single } = splitFunnelRowsByTrack(familyRows);
    const familyMonths =
      targetMonthKey !== null ? 1 : countActiveFunnelMonths(familyRows);
    const familyScoreResult = computeRecruiterScore({
      bulkCounts: bulk,
      singleCounts: single,
      behaviorScore: periodBehaviorScore,
      config,
      periodMonths: familyMonths,
    });

    if (!hasFunnelActivity(familyScoreResult.totalCounts)) {
      continue;
    }

    familyScores.push({
      familyId,
      nameAr: familyInfo.name_ar,
      nameEn: familyInfo.name_en,
      score: familyScoreResult.score,
      isProvisional: familyScoreResult.isProvisional,
      hasSufficientSample: familyScoreResult.hasSufficientSample,
      sampleCount: familyScoreResult.sampleCount,
      minSample: familyScoreResult.minSample,
    });
  }

  familyScores.sort((a, b) => {
    if (a.hasSufficientSample !== b.hasSufficientSample) {
      return a.hasSufficientSample ? -1 : 1;
    }
    const scoreDiff = (b.score ?? -1) - (a.score ?? -1);
    if (scoreDiff !== 0) {
      return scoreDiff;
    }
    if (b.sampleCount !== a.sampleCount) {
      return b.sampleCount - a.sampleCount;
    }
    return a.nameAr.localeCompare(b.nameAr, "ar");
  });

  const effectiveLeaderboardRole: UserRole =
    currentUserRole === "developer" ? "admin" : currentUserRole;

  const leaderboardResult = buildLeaderboardData({
    rows: leaderboardRows,
    behaviorRatings: teamBehaviorRatings,
    config,
    period,
    currentUserId,
    currentUserRole: effectiveLeaderboardRole,
    now,
  });

  const badges = getBadgesForRecruiter(leaderboardResult.badges, targetProfile.id);

  return {
    profile: {
      id: targetProfile.id,
      username: targetProfile.username,
      displayName: targetProfile.display_name,
      role: targetProfile.role,
      avatarUrl: targetProfile.avatar_url,
      isActive: targetProfile.is_active,
      createdAt: targetProfile.created_at,
    },
    period,
    overallScore: overallScoreResult.score,
    isProvisional: overallScoreResult.isProvisional,
    hasSufficientSample: overallScoreResult.hasSufficientSample,
    sampleCount: overallScoreResult.sampleCount,
    minSample: overallScoreResult.minSample,
    behaviorCard,
    kpis,
    funnel,
    trend,
    jobFamilies: familyScores,
    badges,
  };
}
