import { computeRecruiterScore } from "./engine";
import { aggregateFunnelCounts, clampScore, hasFunnelActivity } from "./metrics";
import type { FunnelCounts, FunnelRowInput, ScoringConfig } from "./types";
import { DEFAULT_SCORING_CONFIG } from "./weights";

export const DEFAULT_RECOMMENDATION_LIMIT = 3;

export type RecommendationReasonCode =
  | "strong_specialist"
  | "balanced_fit"
  | "low_workload_fallback";

export interface RecommendationRecruiterInput {
  id: string;
  displayName: string;
  avatarUrl?: string | null;
  isActive?: boolean;
}

export interface RecommendationFunnelRow extends FunnelRowInput {
  recruiter_id?: string | null;
  family_id?: string | null;
  volume_type?: string | null;
  period_date?: string | null;
}

export type NumericLookup =
  | Readonly<Record<string, number | null | undefined>>
  | ReadonlyMap<string, number | null | undefined>;

export interface RecommendRecruitersForFamilyInput {
  familyId: string;
  recruiters: readonly RecommendationRecruiterInput[];
  funnelRows: readonly RecommendationFunnelRow[];
  workloadByRecruiter: NumericLookup;
  behaviorByRecruiter?: NumericLookup;
  config?: ScoringConfig;
}

export interface BuildRecommendationsByFamilyInput
  extends Omit<RecommendRecruitersForFamilyInput, "familyId"> {
  familyIds: readonly string[];
}

export interface RecruiterRecommendation {
  rank: number;
  recruiterId: string;
  displayName: string;
  avatarUrl: string | null;
  familyId: string;
  recommendationScore: number;
  familyScore: number | null;
  familySampleCount: number;
  hasSufficientSample: boolean;
  isProvisional: boolean;
  minSample: number;
  overallScore: number | null;
  overallSampleCount: number;
  activeWorkloadCount: number;
  reasonCode: RecommendationReasonCode;
}

const NEUTRAL_PRIOR_SCORE = 50;
const COLD_START_BASE_SCORE = 45;
const SUFFICIENT_SAMPLE_CONFIDENCE_BONUS = 5;
const WORKLOAD_PENALTY_PER_CANDIDATE = 1.25;
const MAX_WORKLOAD_PENALTY = 25;
const STRONG_SPECIALIST_MIN_SCORE = 70;
const STRONG_SPECIALIST_MAX_WORKLOAD = 15;
const BALANCED_FIT_MIN_SCORE = 55;

function readLookupNumber(lookup: NumericLookup | undefined, key: string): number | null {
  if (!lookup) {
    return null;
  }

  const raw = lookup instanceof Map ? lookup.get(key) : (lookup as Record<string, number | null | undefined>)[key];
  return typeof raw === "number" && Number.isFinite(raw) ? raw : null;
}

function normalizeWorkloadCount(lookup: NumericLookup, recruiterId: string): number {
  const value = readLookupNumber(lookup, recruiterId);
  if (value === null || value <= 0) {
    return 0;
  }
  return Math.round(value);
}

function normalizeBehaviorScore(
  lookup: NumericLookup | undefined,
  recruiterId: string,
): number | null {
  const value = readLookupNumber(lookup, recruiterId);
  if (value === null) {
    return null;
  }
  return clampScore(value, 0, 100);
}

function splitRowsByTrack(rows: readonly RecommendationFunnelRow[]): {
  bulk: FunnelCounts;
  single: FunnelCounts;
} {
  const bulkRows = rows.filter((row) => row.volume_type !== "single");
  const singleRows = rows.filter((row) => row.volume_type === "single");
  return {
    bulk: aggregateFunnelCounts(bulkRows),
    single: aggregateFunnelCounts(singleRows),
  };
}

function countDistinctActiveMonths(rows: readonly RecommendationFunnelRow[]): number {
  const activeMonths = new Set<string>();
  for (const row of rows) {
    if (!row.period_date || row.period_date.length < 7) {
      continue;
    }
    if (hasFunnelActivity(aggregateFunnelCounts([row]))) {
      activeMonths.add(row.period_date.slice(0, 7));
    }
  }
  return Math.max(activeMonths.size, 1);
}

function computeRecommendationScore(params: {
  familyScore: number | null;
  familySampleCount: number;
  hasSufficientSample: boolean;
  overallScore: number | null;
  overallSampleCount: number;
  activeWorkloadCount: number;
  minSample: number;
}): number {
  const {
    familyScore,
    familySampleCount,
    hasSufficientSample,
    overallScore,
    overallSampleCount,
    activeWorkloadCount,
    minSample,
  } = params;

  const safeMinSample = Math.max(1, Math.floor(minSample));
  const sampleRatio = Math.min(1, Math.max(0, familySampleCount) / safeMinSample);
  const overallConfidence = Math.min(1, Math.max(0, overallSampleCount) / safeMinSample);
  const shrunkOverall =
    overallScore !== null
      ? overallScore * overallConfidence + NEUTRAL_PRIOR_SCORE * (1 - overallConfidence)
      : NEUTRAL_PRIOR_SCORE;
  const overallPrior =
    overallScore !== null
      ? shrunkOverall * 0.85 + NEUTRAL_PRIOR_SCORE * 0.15
      : NEUTRAL_PRIOR_SCORE;

  let basePerformance: number;
  if (familyScore !== null && hasSufficientSample) {
    basePerformance = familyScore + SUFFICIENT_SAMPLE_CONFIDENCE_BONUS;
  } else if (familyScore !== null) {
    basePerformance = familyScore * sampleRatio + overallPrior * (1 - sampleRatio);
  } else if (overallScore !== null) {
    basePerformance = overallPrior;
  } else {
    basePerformance = COLD_START_BASE_SCORE;
  }

  const workloadPenalty = Math.min(
    MAX_WORKLOAD_PENALTY,
    Math.max(0, activeWorkloadCount) * WORKLOAD_PENALTY_PER_CANDIDATE,
  );

  return Math.round(clampScore(basePerformance - workloadPenalty, 0, 100));
}

function resolveReasonCode(params: {
  familyScore: number | null;
  familySampleCount: number;
  hasSufficientSample: boolean;
  overallScore: number | null;
  activeWorkloadCount: number;
}): RecommendationReasonCode {
  const {
    familyScore,
    familySampleCount,
    hasSufficientSample,
    overallScore,
    activeWorkloadCount,
  } = params;

  if (
    hasSufficientSample &&
    familyScore !== null &&
    familyScore >= STRONG_SPECIALIST_MIN_SCORE &&
    activeWorkloadCount <= STRONG_SPECIALIST_MAX_WORKLOAD
  ) {
    return "strong_specialist";
  }

  if (
    (hasSufficientSample && familyScore !== null) ||
    (familySampleCount > 0 && familyScore !== null && familyScore >= BALANCED_FIT_MIN_SCORE) ||
    (overallScore !== null && overallScore >= BALANCED_FIT_MIN_SCORE)
  ) {
    return "balanced_fit";
  }

  return "low_workload_fallback";
}

function compareRecommendations(a: RecruiterRecommendation, b: RecruiterRecommendation): number {
  if (b.recommendationScore !== a.recommendationScore) {
    return b.recommendationScore - a.recommendationScore;
  }
  if (a.hasSufficientSample !== b.hasSufficientSample) {
    return a.hasSufficientSample ? -1 : 1;
  }
  const familyDiff = (b.familyScore ?? -1) - (a.familyScore ?? -1);
  if (familyDiff !== 0) {
    return familyDiff;
  }
  if (a.activeWorkloadCount !== b.activeWorkloadCount) {
    return a.activeWorkloadCount - b.activeWorkloadCount;
  }
  if (b.familySampleCount !== a.familySampleCount) {
    return b.familySampleCount - a.familySampleCount;
  }
  const overallDiff = (b.overallScore ?? -1) - (a.overallScore ?? -1);
  if (overallDiff !== 0) {
    return overallDiff;
  }
  const nameOrder = a.displayName.localeCompare(b.displayName, "ar");
  if (nameOrder !== 0) {
    return nameOrder;
  }
  return a.recruiterId.localeCompare(b.recruiterId);
}

/**
 * Ranks active recruiters for a target job family by combining family-specific
 * performance score, minimum-sample confidence, overall fallback strength, and
 * active pipeline workload.
 */
export function recommendRecruitersForFamily(
  input: RecommendRecruitersForFamilyInput,
): RecruiterRecommendation[] {
  const {
    familyId,
    recruiters,
    funnelRows,
    workloadByRecruiter,
    behaviorByRecruiter,
    config = DEFAULT_SCORING_CONFIG,
  } = input;

  const activeRecruiters = recruiters.filter((recruiter) => recruiter.isActive !== false);
  if (activeRecruiters.length === 0) {
    return [];
  }

  const rowsByRecruiter = new Map<string, RecommendationFunnelRow[]>();
  for (const row of funnelRows) {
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

  const recommendations: RecruiterRecommendation[] = activeRecruiters.map((recruiter) => {
    const recruiterRows = rowsByRecruiter.get(recruiter.id) ?? [];
    const familyRows = familyId
      ? recruiterRows.filter((row) => row.family_id === familyId)
      : [];

    const behaviorScore = normalizeBehaviorScore(behaviorByRecruiter, recruiter.id);
    const activeWorkloadCount = normalizeWorkloadCount(workloadByRecruiter, recruiter.id);

    const familyTracks = splitRowsByTrack(familyRows);
    const familyResult = computeRecruiterScore({
      bulkCounts: familyTracks.bulk,
      singleCounts: familyTracks.single,
      behaviorScore,
      config,
      periodMonths: countDistinctActiveMonths(familyRows),
    });

    const overallTracks = splitRowsByTrack(recruiterRows);
    const overallResult = computeRecruiterScore({
      bulkCounts: overallTracks.bulk,
      singleCounts: overallTracks.single,
      behaviorScore,
      config,
      periodMonths: countDistinctActiveMonths(recruiterRows),
    });

    const familySampleCount = familyResult.sampleCount;
    const hasSufficientSample = familySampleCount >= config.minSample;
    const isProvisional = familyResult.isProvisional || !hasSufficientSample;

    const recommendationScore = computeRecommendationScore({
      familyScore: familyResult.score,
      familySampleCount,
      hasSufficientSample,
      overallScore: overallResult.score,
      overallSampleCount: overallResult.sampleCount,
      activeWorkloadCount,
      minSample: config.minSample,
    });

    const reasonCode = resolveReasonCode({
      familyScore: familyResult.score,
      familySampleCount,
      hasSufficientSample,
      overallScore: overallResult.score,
      activeWorkloadCount,
    });

    return {
      rank: 0,
      recruiterId: recruiter.id,
      displayName: recruiter.displayName,
      avatarUrl: recruiter.avatarUrl ?? null,
      familyId,
      recommendationScore,
      familyScore: familyResult.score,
      familySampleCount,
      hasSufficientSample,
      isProvisional,
      minSample: config.minSample,
      overallScore: overallResult.score,
      overallSampleCount: overallResult.sampleCount,
      activeWorkloadCount,
      reasonCode,
    };
  });

  recommendations.sort(compareRecommendations);

  return recommendations.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));
}

/**
 * Returns the top N recruiter recommendations from an already-sorted recommendation list.
 */
export function getTopRecruiterRecommendations(
  recommendations: readonly RecruiterRecommendation[],
  limit = DEFAULT_RECOMMENDATION_LIMIT,
): RecruiterRecommendation[] {
  if (!Number.isFinite(limit) || limit <= 0) {
    return [];
  }
  return recommendations.slice(0, Math.floor(limit));
}

/**
 * Precomputes recruiter recommendations for every requested job family on the server
 * so UI drawers/forms can switch families instantly with zero client queries.
 */
export function buildRecommendationsByFamily(
  input: BuildRecommendationsByFamilyInput,
): Record<string, RecruiterRecommendation[]> {
  const { familyIds, ...rest } = input;
  const result: Record<string, RecruiterRecommendation[]> = {};

  for (const familyId of familyIds) {
    if (!familyId || Object.prototype.hasOwnProperty.call(result, familyId)) {
      continue;
    }
    result[familyId] = recommendRecruitersForFamily({
      ...rest,
      familyId,
    });
  }

  return result;
}
