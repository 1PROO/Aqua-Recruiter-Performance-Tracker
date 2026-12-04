import type { FunnelCounts } from "./types";
import { DEFAULT_MIN_SAMPLE } from "./weights";

export const MONTHLY_BADGE_IDS = [
  "top_interviews",
  "best_retention",
  "most_improved",
  "top_scorer",
  "call_champion",
] as const;

export type MonthlyBadgeId = (typeof MONTHLY_BADGE_IDS)[number];

export interface MonthlyBadgeInputEntry {
  recruiterId: string;
  displayName: string;
  counts: FunnelCounts;
  score: number | null;
  hasSufficientSample: boolean;
  previousScore?: number | null;
}

export interface MonthlyBadgeAward {
  badgeId: MonthlyBadgeId;
  recruiterId: string;
  displayName: string;
  metricValue: number;
  denominator: number | null;
}

function toSafeCount(value: number | null | undefined): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}

function normalizeMinSample(minSample: number): number {
  return typeof minSample === "number" && Number.isFinite(minSample) && minSample >= 1
    ? Math.floor(minSample)
    : DEFAULT_MIN_SAMPLE;
}

function sortByRecruiterId<T extends { recruiterId: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.recruiterId.localeCompare(b.recruiterId));
}

function awardMaxMetric<T extends MonthlyBadgeInputEntry>(params: {
  badgeId: MonthlyBadgeId;
  entries: readonly MonthlyBadgeInputEntry[];
  selectMetric: (entry: MonthlyBadgeInputEntry) => number | null;
  selectDenominator?: (entry: T) => number | null;
}): MonthlyBadgeAward[] {
  const { badgeId, entries, selectMetric, selectDenominator } = params;
  let bestValue = -Infinity;
  const winners: Array<{ entry: MonthlyBadgeInputEntry; value: number }> = [];

  for (const entry of entries) {
    const value = selectMetric(entry);
    if (value === null || !Number.isFinite(value)) {
      continue;
    }
    if (value > bestValue) {
      bestValue = value;
      winners.length = 0;
      winners.push({ entry, value });
    } else if (value === bestValue) {
      winners.push({ entry, value });
    }
  }

  return sortByRecruiterId(
    winners.map(({ entry, value }) => ({
      badgeId,
      recruiterId: entry.recruiterId,
      displayName: entry.displayName,
      metricValue: value,
      denominator: selectDenominator ? selectDenominator(entry as T) : null,
    })),
  );
}

function computeBestRetentionAwards(
  entries: readonly MonthlyBadgeInputEntry[],
  minSample: number,
): MonthlyBadgeAward[] {
  const withRetention = entries
    .map((entry) => ({
      entry,
      retained: toSafeCount(entry.counts.retained_30d_count),
      matured: toSafeCount(entry.counts.retention_matured_count),
    }))
    .filter((item) => item.matured >= 1 && item.retained > 0);

  if (withRetention.length === 0) {
    return [];
  }

  const meetingMinSample = withRetention.filter((item) => item.matured >= minSample);
  const pool = meetingMinSample.length > 0 ? meetingMinSample : withRetention;

  let best = pool[0]!;
  let winners = [best];

  for (let index = 1; index < pool.length; index += 1) {
    const current = pool[index]!;
    // Compare exact fractions retained / matured via cross-multiplication to avoid float drift
    const leftCross = current.retained * best.matured;
    const rightCross = best.retained * current.matured;

    if (leftCross > rightCross || (leftCross === rightCross && current.matured > best.matured)) {
      best = current;
      winners = [current];
    } else if (leftCross === rightCross && current.matured === best.matured) {
      winners.push(current);
    }
  }

  return sortByRecruiterId(
    winners.map((winner) => ({
      badgeId: "best_retention" as const,
      recruiterId: winner.entry.recruiterId,
      displayName: winner.entry.displayName,
      metricValue: Math.round((winner.retained / winner.matured) * 100),
      denominator: winner.matured,
    })),
  );
}

/**
 * Computes monthly team achievement badges from recruiter funnel entries and scores.
 * Pure TypeScript function with deterministic tie handling.
 */
export function computeMonthlyBadges(
  entries: readonly MonthlyBadgeInputEntry[],
  minSample = DEFAULT_MIN_SAMPLE,
): MonthlyBadgeAward[] {
  if (entries.length === 0) {
    return [];
  }

  const safeMinSample = normalizeMinSample(minSample);

  const topInterviews = awardMaxMetric({
    badgeId: "top_interviews",
    entries,
    selectMetric: (entry) => {
      const attended = toSafeCount(entry.counts.interviews_attended_count);
      return attended > 0 ? attended : null;
    },
    selectDenominator: (entry) => {
      const scheduled = toSafeCount(entry.counts.interviews_scheduled_count);
      return scheduled > 0 ? scheduled : null;
    },
  });

  const bestRetention = computeBestRetentionAwards(entries, safeMinSample);

  const mostImproved = awardMaxMetric({
    badgeId: "most_improved",
    entries,
    selectMetric: (entry) => {
      if (
        typeof entry.score !== "number" ||
        !Number.isFinite(entry.score) ||
        typeof entry.previousScore !== "number" ||
        !Number.isFinite(entry.previousScore)
      ) {
        return null;
      }
      const delta = Math.round((entry.score - entry.previousScore) * 10) / 10;
      return delta > 0 ? delta : null;
    },
  });

  const topScorer = awardMaxMetric({
    badgeId: "top_scorer",
    entries,
    selectMetric: (entry) => {
      if (
        !entry.hasSufficientSample ||
        typeof entry.score !== "number" ||
        !Number.isFinite(entry.score) ||
        entry.score <= 0
      ) {
        return null;
      }
      return entry.score;
    },
    selectDenominator: () => 100,
  });

  const callChampion = awardMaxMetric({
    badgeId: "call_champion",
    entries,
    selectMetric: (entry) => {
      const calls = toSafeCount(entry.counts.calls_count);
      return calls > 0 ? calls : null;
    },
  });

  return [
    ...topScorer,
    ...topInterviews,
    ...bestRetention,
    ...mostImproved,
    ...callChampion,
  ];
}

/**
 * Returns all monthly badges earned by a specific recruiter.
 */
export function getBadgesForRecruiter(
  badges: readonly MonthlyBadgeAward[],
  recruiterId: string,
): MonthlyBadgeAward[] {
  return badges.filter((badge) => badge.recruiterId === recruiterId);
}
