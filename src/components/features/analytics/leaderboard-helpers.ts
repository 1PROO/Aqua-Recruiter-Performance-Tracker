import { formatInTimeZone } from "date-fns-tz";
import { APP_TIMEZONE, getCairoMonthStart } from "@/lib/dates";
import type { UserRole } from "@/lib/permissions";
import {
  aggregateFunnelCounts,
  computeMonthlyBadges,
  computeRecruiterScore,
  hasFunnelActivity,
  type FunnelCounts,
  type LeaderboardMode,
  type MonthlyBadgeAward,
  type MonthlyBadgeInputEntry,
  type ScoringConfig,
} from "@/lib/scoring";
import type { Database } from "@/types/database.types";

export const LEADERBOARD_PERIODS = ["this_month", "last_month", "all_time"] as const;

export type LeaderboardPeriod = (typeof LEADERBOARD_PERIODS)[number];

export type LeaderboardRowInput = Database["public"]["Views"]["v_team_leaderboard"]["Row"];

/**
 * Server-only input shape for monthly behavior ratings.
 * Never include this type or its values in Client Component props.
 */
export interface BehaviorRatingServerRow {
  recruiter_id: string;
  month: string;
  score: number;
}

export interface LeaderboardCountsSummary {
  registered: number;
  interviewsAttended: number;
  contracts: number;
  retained30d: number;
  retentionMatured: number;
  calls: number;
}

export interface LeaderboardEntry {
  recruiterId: string;
  displayName: string;
  avatarUrl: string | null;
  rank: number;
  score: number | null;
  isProvisional: boolean;
  hasSufficientSample: boolean;
  isCurrentUser: boolean;
  canViewProfile: boolean;
  counts: LeaderboardCountsSummary;
}

export interface LeaderboardTeamSummary {
  teamCount: number;
  totalRegistered: number;
  totalInterviewsAttended: number;
  totalContracts: number;
  totalRetained30d: number;
}

export interface LeaderboardMonthKeys {
  thisMonthKey: string;
  lastMonthKey: string;
  twoMonthsAgoKey: string;
}

export interface BuildLeaderboardInput {
  rows: readonly LeaderboardRowInput[];
  behaviorRatings?: readonly BehaviorRatingServerRow[];
  config: ScoringConfig;
  period: LeaderboardPeriod;
  currentUserId: string;
  currentUserRole: UserRole;
  now?: Date;
}

export interface BuildLeaderboardResult {
  entries: LeaderboardEntry[];
  currentUserEntry: LeaderboardEntry | null;
  badges: MonthlyBadgeAward[];
  summary: LeaderboardTeamSummary;
  isTop3Filtered: boolean;
  totalTeamCount: number;
}

/**
 * Safely parses the `?period=` query parameter into a supported leaderboard period.
 */
export function parseLeaderboardPeriod(raw?: string | string[] | null): LeaderboardPeriod {
  const candidate = Array.isArray(raw) ? raw[0] : raw;
  if (candidate === "last_month" || candidate === "all_time" || candidate === "this_month") {
    return candidate;
  }
  return "this_month";
}

/**
 * Resolves `YYYY-MM-01` Cairo month keys for current, previous, and two-months-ago periods.
 */
export function resolveLeaderboardMonthKeys(now: Date = new Date()): LeaderboardMonthKeys {
  const thisMonthStart = getCairoMonthStart(now);
  const lastMonthStart = getCairoMonthStart(new Date(thisMonthStart.getTime() - 1));
  const twoMonthsAgoStart = getCairoMonthStart(new Date(lastMonthStart.getTime() - 1));

  return {
    thisMonthKey: formatInTimeZone(thisMonthStart, APP_TIMEZONE, "yyyy-MM-01"),
    lastMonthKey: formatInTimeZone(lastMonthStart, APP_TIMEZONE, "yyyy-MM-01"),
    twoMonthsAgoKey: formatInTimeZone(twoMonthsAgoStart, APP_TIMEZONE, "yyyy-MM-01"),
  };
}

/**
 * Normalizes Postgres date strings (`YYYY-MM-DD` or ISO timestamp) to `YYYY-MM-01` month key.
 */
export function normalizeMonthKey(rawMonth: string | null | undefined): string | null {
  if (!rawMonth) {
    return null;
  }
  const trimmed = rawMonth.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return `${trimmed.slice(0, 7)}-01`;
  }
  return null;
}

/**
 * Determines whether the caller may navigate to a recruiter's profile page.
 */
export function canLinkToRecruiterProfile(
  callerRole: UserRole,
  callerUserId: string,
  targetRecruiterId: string,
): boolean {
  return callerRole === "admin" || callerRole === "viewer" || targetRecruiterId === callerUserId;
}

/**
 * Filters ranked leaderboard entries according to `leaderboard_mode` and caller role.
 * Admins and viewers always see the full ranking; recruiters in `top3_plus_me` / `top3_me`
 * receive only top 3 ranks plus their own row.
 */
export function filterLeaderboardEntriesByMode(
  rankedEntries: readonly LeaderboardEntry[],
  mode: LeaderboardMode | "top3_me",
  callerRole: UserRole,
): { entries: LeaderboardEntry[]; isTop3Filtered: boolean } {
  const isRestrictedMode = callerRole === "recruiter" && mode !== "full";
  if (!isRestrictedMode) {
    return {
      entries: [...rankedEntries],
      isTop3Filtered: false,
    };
  }

  return {
    entries: rankedEntries.filter((entry) => entry.rank <= 3 || entry.isCurrentUser),
    isTop3Filtered: true,
  };
}

function getBehaviorScoreForMonth(
  ratings: readonly BehaviorRatingServerRow[],
  recruiterId: string,
  monthKey: string,
): number | null {
  const match = ratings.find(
    (rating) =>
      rating.recruiter_id === recruiterId && normalizeMonthKey(rating.month) === monthKey,
  );
  return match ? match.score : null;
}

function getAverageBehaviorScore(
  ratings: readonly BehaviorRatingServerRow[],
  recruiterId: string,
): number | null {
  const recruiterRatings = ratings.filter(
    (rating) => rating.recruiter_id === recruiterId && Number.isFinite(rating.score),
  );
  if (recruiterRatings.length === 0) {
    return null;
  }
  const sum = recruiterRatings.reduce((acc, item) => acc + item.score, 0);
  return Math.round(sum / recruiterRatings.length);
}

function splitTrackCounts(rows: readonly LeaderboardRowInput[]): {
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

function countActiveMonths(rows: readonly LeaderboardRowInput[]): number {
  const monthsWithActivity = new Set<string>();
  for (const row of rows) {
    const monthKey = normalizeMonthKey(row.month_cairo);
    if (!monthKey) {
      continue;
    }
    const rowCounts = aggregateFunnelCounts([row]);
    if (hasFunnelActivity(rowCounts)) {
      monthsWithActivity.add(monthKey);
    }
  }
  return Math.max(monthsWithActivity.size, 1);
}

/**
 * Aggregates safe team leaderboard view rows, scores each recruiter in memory on the server,
 * computes monthly team badges, and strips restricted rows when `top3_plus_me` is enabled.
 */
export function buildLeaderboardData(input: BuildLeaderboardInput): BuildLeaderboardResult {
  const {
    rows,
    behaviorRatings = [],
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
  const previousMonthKey =
    period === "this_month"
      ? monthKeys.lastMonthKey
      : period === "last_month"
        ? monthKeys.twoMonthsAgoKey
        : null;

  const targetRows =
    targetMonthKey !== null
      ? rows.filter((row) => normalizeMonthKey(row.month_cairo) === targetMonthKey)
      : rows;

  if (targetRows.length === 0) {
    return {
      entries: [],
      currentUserEntry: null,
      badges: [],
      summary: {
        teamCount: 0,
        totalRegistered: 0,
        totalInterviewsAttended: 0,
        totalContracts: 0,
        totalRetained30d: 0,
      },
      isTop3Filtered: currentUserRole === "recruiter" && config.leaderboardMode !== "full",
      totalTeamCount: 0,
    };
  }

  const rowsByRecruiter = new Map<
    string,
    {
      recruiterId: string;
      displayName: string;
      avatarUrl: string | null;
      targetRows: LeaderboardRowInput[];
      previousRows: LeaderboardRowInput[];
    }
  >();

  for (const row of targetRows) {
    let bucket = rowsByRecruiter.get(row.recruiter_id);
    if (!bucket) {
      bucket = {
        recruiterId: row.recruiter_id,
        displayName: row.display_name,
        avatarUrl: row.avatar_url,
        targetRows: [],
        previousRows: [],
      };
      rowsByRecruiter.set(row.recruiter_id, bucket);
    }
    bucket.targetRows.push(row);
  }

  if (previousMonthKey !== null) {
    for (const row of rows) {
      if (normalizeMonthKey(row.month_cairo) !== previousMonthKey) {
        continue;
      }
      const bucket = rowsByRecruiter.get(row.recruiter_id);
      if (bucket) {
        bucket.previousRows.push(row);
      }
    }
  }

  interface ScoredInternalEntry {
    recruiterId: string;
    displayName: string;
    avatarUrl: string | null;
    score: number | null;
    isProvisional: boolean;
    hasSufficientSample: boolean;
    previousScore: number | null;
    totalCounts: FunnelCounts;
  }

  const scoredEntries: ScoredInternalEntry[] = [];

  for (const bucket of rowsByRecruiter.values()) {
    const { bulk, single } = splitTrackCounts(bucket.targetRows);
    const periodMonths = targetMonthKey !== null ? 1 : countActiveMonths(bucket.targetRows);
    const behaviorScore =
      targetMonthKey !== null
        ? getBehaviorScoreForMonth(behaviorRatings, bucket.recruiterId, targetMonthKey)
        : getAverageBehaviorScore(behaviorRatings, bucket.recruiterId);

    const scoreResult = computeRecruiterScore({
      bulkCounts: bulk,
      singleCounts: single,
      behaviorScore,
      config,
      periodMonths,
    });

    let previousScore: number | null = null;
    if (previousMonthKey !== null && bucket.previousRows.length > 0) {
      const prevSplit = splitTrackCounts(bucket.previousRows);
      const prevBehavior = getBehaviorScoreForMonth(
        behaviorRatings,
        bucket.recruiterId,
        previousMonthKey,
      );
      const prevScoreResult = computeRecruiterScore({
        bulkCounts: prevSplit.bulk,
        singleCounts: prevSplit.single,
        behaviorScore: prevBehavior,
        config,
        periodMonths: 1,
      });
      previousScore = hasFunnelActivity(prevScoreResult.totalCounts) ? prevScoreResult.score : null;
    }

    scoredEntries.push({
      recruiterId: bucket.recruiterId,
      displayName: bucket.displayName,
      avatarUrl: bucket.avatarUrl,
      score: scoreResult.score,
      isProvisional: scoreResult.isProvisional,
      hasSufficientSample: scoreResult.hasSufficientSample,
      previousScore,
      totalCounts: scoreResult.totalCounts,
    });
  }

  scoredEntries.sort((a, b) => {
    const aHasScore = a.score !== null;
    const bHasScore = b.score !== null;
    if (aHasScore !== bHasScore) {
      return aHasScore ? -1 : 1;
    }

    if (a.hasSufficientSample !== b.hasSufficientSample) {
      return a.hasSufficientSample ? -1 : 1;
    }

    const aScore = a.score ?? -1;
    const bScore = b.score ?? -1;
    if (aScore !== bScore) {
      return bScore - aScore;
    }

    if (a.totalCounts.retained_30d_count !== b.totalCounts.retained_30d_count) {
      return b.totalCounts.retained_30d_count - a.totalCounts.retained_30d_count;
    }

    if (a.totalCounts.contracts_signed_count !== b.totalCounts.contracts_signed_count) {
      return b.totalCounts.contracts_signed_count - a.totalCounts.contracts_signed_count;
    }

    if (a.totalCounts.registered_count !== b.totalCounts.registered_count) {
      return b.totalCounts.registered_count - a.totalCounts.registered_count;
    }

    const nameDiff = a.displayName.localeCompare(b.displayName, "ar");
    if (nameDiff !== 0) {
      return nameDiff;
    }

    return a.recruiterId.localeCompare(b.recruiterId);
  });

  const rankedEntries: LeaderboardEntry[] = scoredEntries.map((entry, index) => ({
    recruiterId: entry.recruiterId,
    displayName: entry.displayName,
    avatarUrl: entry.avatarUrl,
    rank: index + 1,
    score: entry.score,
    isProvisional: entry.isProvisional,
    hasSufficientSample: entry.hasSufficientSample,
    isCurrentUser: entry.recruiterId === currentUserId,
    canViewProfile: canLinkToRecruiterProfile(currentUserRole, currentUserId, entry.recruiterId),
    counts: {
      registered: entry.totalCounts.registered_count,
      interviewsAttended: entry.totalCounts.interviews_attended_count,
      contracts: entry.totalCounts.contracts_signed_count,
      retained30d: entry.totalCounts.retained_30d_count,
      retentionMatured: entry.totalCounts.retention_matured_count,
      calls: entry.totalCounts.calls_count,
    },
  }));

  const badgeInputs: MonthlyBadgeInputEntry[] = scoredEntries.map((entry) => ({
    recruiterId: entry.recruiterId,
    displayName: entry.displayName,
    counts: entry.totalCounts,
    score: entry.score,
    hasSufficientSample: entry.hasSufficientSample,
    previousScore: entry.previousScore,
  }));

  const badges = computeMonthlyBadges(badgeInputs, config.minSample);

  const summary = rankedEntries.reduce<LeaderboardTeamSummary>(
    (acc, entry) => ({
      teamCount: acc.teamCount + 1,
      totalRegistered: acc.totalRegistered + entry.counts.registered,
      totalInterviewsAttended: acc.totalInterviewsAttended + entry.counts.interviewsAttended,
      totalContracts: acc.totalContracts + entry.counts.contracts,
      totalRetained30d: acc.totalRetained30d + entry.counts.retained30d,
    }),
    {
      teamCount: 0,
      totalRegistered: 0,
      totalInterviewsAttended: 0,
      totalContracts: 0,
      totalRetained30d: 0,
    },
  );

  const currentUserEntry = rankedEntries.find((entry) => entry.isCurrentUser) ?? null;
  const { entries: visibleEntries, isTop3Filtered } = filterLeaderboardEntriesByMode(
    rankedEntries,
    config.leaderboardMode,
    currentUserRole,
  );

  return {
    entries: visibleEntries,
    currentUserEntry,
    badges,
    summary,
    isTop3Filtered,
    totalTeamCount: rankedEntries.length,
  };
}
