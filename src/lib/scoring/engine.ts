import {
  clampScore,
  computeAcceptanceMetric,
  computeBehaviorMetric,
  computeContractsMetric,
  computeReachRateMetric,
  computeRetentionMetric,
  computeScreeningQualityMetric,
  computeShowRateMetric,
  computeSpeedMetric,
  computeVolumeMetric,
  EMPTY_FUNNEL_COUNTS,
  aggregateFunnelCounts,
  hasFunnelActivity,
} from "./metrics";
import type {
  ComputeRecruiterScoreInput,
  MetricKey,
  MetricResult,
  RecruiterScoreResult,
  ScoreTrackInput,
  TrackScoreResult,
  TrackType,
  WeightedMetricResult,
} from "./types";
import { DEFAULT_SCORING_CONFIG } from "./weights";

interface WeightedEntry<K extends MetricKey> {
  metric: MetricResult<K>;
  configuredWeight: number;
}

function finalizeTrackScore(params: {
  track: TrackType;
  entries: WeightedEntry<MetricKey>[];
  informationalMetrics: MetricResult[];
  retentionPending: boolean;
  counts: ScoreTrackInput["counts"];
  minSample: number;
}): TrackScoreResult {
  const { track, entries, informationalMetrics, retentionPending, counts, minSample } = params;

  const excludedMetrics: MetricKey[] = [];
  let activeWeightSum = 0;

  for (const entry of entries) {
    if (entry.configuredWeight > 0) {
      if (entry.metric.hasData && entry.metric.score !== null) {
        activeWeightSum += entry.configuredWeight;
      } else {
        excludedMetrics.push(entry.metric.key);
      }
    }
  }

  let weightedSum = 0;
  const metrics: WeightedMetricResult[] = entries.map((entry) => {
    const included =
      entry.configuredWeight > 0 &&
      entry.metric.hasData &&
      entry.metric.score !== null &&
      activeWeightSum > 0;

    const effectiveWeight = included ? (entry.configuredWeight / activeWeightSum) * 100 : 0;

    if (included && entry.metric.score !== null) {
      weightedSum += entry.metric.score * (entry.configuredWeight / activeWeightSum);
    }

    return {
      ...entry.metric,
      configuredWeight: entry.configuredWeight,
      effectiveWeight,
      included,
    };
  });

  const sampleCount = counts.registered_count;
  const hasSufficientSample = sampleCount >= minSample;
  const isProvisional = excludedMetrics.length > 0 || !hasSufficientSample;
  const score = activeWeightSum > 0 ? Math.round(clampScore(weightedSum, 0, 100)) : null;

  return {
    track,
    score,
    isProvisional,
    hasSufficientSample,
    sampleCount,
    minSample,
    retentionPending,
    metrics,
    excludedMetrics,
    informationalMetrics,
    counts,
  };
}

/**
 * Scores a single funnel track (`bulk` or `single`) using dynamic weight re-normalization,
 * minimum sample threshold, and provisional flagging.
 */
export function scoreTrackFunnel(input: ScoreTrackInput): TrackScoreResult {
  const {
    counts,
    track,
    behaviorScore = null,
    config = DEFAULT_SCORING_CONFIG,
    periodMonths = 1,
  } = input;

  const showRate = computeShowRateMetric(counts);
  const contracts = computeContractsMetric(counts);
  const retention = computeRetentionMetric(counts);
  const behavior = computeBehaviorMetric(behaviorScore);
  const reachRate = computeReachRateMetric(counts);

  if (track === "bulk") {
    const volume = computeVolumeMetric(counts, config.targets, periodMonths);
    const acceptance = computeAcceptanceMetric(counts);

    return finalizeTrackScore({
      track,
      entries: [
        { metric: volume, configuredWeight: config.bulkWeights.volume },
        { metric: showRate, configuredWeight: config.bulkWeights.show_rate },
        { metric: acceptance, configuredWeight: config.bulkWeights.acceptance },
        { metric: contracts, configuredWeight: config.bulkWeights.contracts },
        { metric: retention, configuredWeight: config.bulkWeights.retention_30 },
        { metric: behavior, configuredWeight: config.bulkWeights.behavior },
      ],
      informationalMetrics: [reachRate],
      retentionPending: retention.retentionPending,
      counts,
      minSample: config.minSample,
    });
  }

  const screeningQuality = computeScreeningQualityMetric(counts);
  const speed = computeSpeedMetric(counts, config.targets);
  const acceptanceInfo = computeAcceptanceMetric(counts);

  return finalizeTrackScore({
    track,
    entries: [
      { metric: screeningQuality, configuredWeight: config.singleWeights.screening_quality },
      { metric: showRate, configuredWeight: config.singleWeights.show_rate },
      { metric: contracts, configuredWeight: config.singleWeights.contracts },
      { metric: retention, configuredWeight: config.singleWeights.retention_30 },
      { metric: speed, configuredWeight: config.singleWeights.speed },
      { metric: behavior, configuredWeight: config.singleWeights.behavior },
    ],
    informationalMetrics: [reachRate, acceptanceInfo],
    retentionPending: retention.retentionPending,
    counts,
    minSample: config.minSample,
  });
}

/**
 * Computes bulk, single, and combined overall recruiter scores from track funnel counts.
 * Behavior score is only applied to tracks that have funnel activity so empty tracks
 * do not produce phantom scores.
 */
export function computeRecruiterScore(input: ComputeRecruiterScoreInput): RecruiterScoreResult {
  const {
    bulkCounts: rawBulkCounts = null,
    singleCounts: rawSingleCounts = null,
    behaviorScore = null,
    config = DEFAULT_SCORING_CONFIG,
    periodMonths = 1,
  } = input;

  const bulkCounts = rawBulkCounts ?? { ...EMPTY_FUNNEL_COUNTS };
  const singleCounts = rawSingleCounts ?? { ...EMPTY_FUNNEL_COUNTS };

  const bulkActive = hasFunnelActivity(bulkCounts);
  const singleActive = hasFunnelActivity(singleCounts);

  const bulk = scoreTrackFunnel({
    counts: bulkCounts,
    track: "bulk",
    behaviorScore: bulkActive ? behaviorScore : null,
    config,
    periodMonths,
  });

  const single = scoreTrackFunnel({
    counts: singleCounts,
    track: "single",
    behaviorScore: singleActive ? behaviorScore : null,
    config,
    periodMonths,
  });

  const totalCounts = aggregateFunnelCounts([bulkCounts, singleCounts]);
  const sampleCount = totalCounts.registered_count;
  const hasSufficientSample = sampleCount >= config.minSample;

  const activeResults: TrackScoreResult[] = [];
  if (bulkActive && bulk.score !== null) {
    activeResults.push(bulk);
  }
  if (singleActive && single.score !== null) {
    activeResults.push(single);
  }

  let overallScore: number | null = null;
  if (activeResults.length === 1 && activeResults[0]) {
    overallScore = activeResults[0].score;
  } else if (activeResults.length === 2 && bulk.score !== null && single.score !== null) {
    const totalTrackSamples = bulk.sampleCount + single.sampleCount;
    if (totalTrackSamples > 0) {
      overallScore = Math.round(
        clampScore(
          (bulk.score * bulk.sampleCount + single.score * single.sampleCount) / totalTrackSamples,
          0,
          100,
        ),
      );
    } else {
      overallScore = Math.round(clampScore((bulk.score + single.score) / 2, 0, 100));
    }
  }

  const normalizedBehavior =
    typeof behaviorScore === "number" && Number.isFinite(behaviorScore)
      ? clampScore(behaviorScore, 0, 100)
      : null;

  const isProvisional =
    activeResults.length === 0
      ? !hasSufficientSample
      : activeResults.some((result) => result.isProvisional) || !hasSufficientSample;

  return {
    score: overallScore,
    isProvisional,
    hasSufficientSample,
    sampleCount,
    minSample: config.minSample,
    retentionPending: bulk.retentionPending || single.retentionPending,
    activeTracks: activeResults.map((result) => result.track),
    bulk,
    single,
    totalCounts,
    behaviorScore: normalizedBehavior,
  };
}
