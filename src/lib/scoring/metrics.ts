import type {
  FunnelCounts,
  FunnelRowInput,
  MetricKey,
  MetricResult,
  RetentionMetricResult,
  ScoreTargets,
} from "./types";

export const EMPTY_FUNNEL_COUNTS: Readonly<FunnelCounts> = Object.freeze({
  registered_count: 0,
  calls_count: 0,
  answered_calls_count: 0,
  interviews_scheduled_count: 0,
  interviews_attended_count: 0,
  no_show_count: 0,
  sent_to_manager_count: 0,
  accepted_count: 0,
  rejected_count: 0,
  contracts_signed_count: 0,
  training_attended_count: 0,
  work_started_count: 0,
  did_not_start_count: 0,
  retained_30d_count: 0,
  left_before_30d_count: 0,
  retention_matured_count: 0,
  speed_days_sum: 0,
  speed_sample_count: 0,
});

function toSafeCount(value: number | null | undefined): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}

export function clampScore(value: number, min = 0, max = 100): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

/**
 * Sums funnel rows from `v_recruiter_funnel` or `v_team_leaderboard` into a single `FunnelCounts`.
 */
export function aggregateFunnelCounts(
  rows?: readonly (FunnelRowInput | null | undefined)[] | null,
): FunnelCounts {
  const totals: FunnelCounts = { ...EMPTY_FUNNEL_COUNTS };

  if (!rows) {
    return totals;
  }

  for (const row of rows) {
    if (!row) {
      continue;
    }
    totals.registered_count += toSafeCount(row.registered_count);
    totals.calls_count += toSafeCount(row.calls_count);
    totals.answered_calls_count += toSafeCount(row.answered_calls_count);
    totals.interviews_scheduled_count += toSafeCount(row.interviews_scheduled_count);
    totals.interviews_attended_count += toSafeCount(row.interviews_attended_count);
    totals.no_show_count += toSafeCount(row.no_show_count);
    totals.sent_to_manager_count += toSafeCount(row.sent_to_manager_count);
    totals.accepted_count += toSafeCount(row.accepted_count);
    totals.rejected_count += toSafeCount(row.rejected_count);
    totals.contracts_signed_count += toSafeCount(row.contracts_signed_count);
    totals.training_attended_count += toSafeCount(row.training_attended_count);
    totals.work_started_count += toSafeCount(row.work_started_count);
    totals.did_not_start_count += toSafeCount(row.did_not_start_count);
    totals.retained_30d_count += toSafeCount(row.retained_30d_count);
    totals.left_before_30d_count += toSafeCount(row.left_before_30d_count);
    totals.retention_matured_count += toSafeCount(row.retention_matured_count);
    totals.speed_days_sum += toSafeCount(row.speed_days_sum);
    totals.speed_sample_count += toSafeCount(row.speed_sample_count);
  }

  return totals;
}

/**
 * Returns true if any funnel activity counter in `counts` is greater than zero.
 */
export function hasFunnelActivity(counts: FunnelCounts): boolean {
  return (
    counts.registered_count > 0 ||
    counts.calls_count > 0 ||
    counts.answered_calls_count > 0 ||
    counts.interviews_scheduled_count > 0 ||
    counts.interviews_attended_count > 0 ||
    counts.no_show_count > 0 ||
    counts.sent_to_manager_count > 0 ||
    counts.accepted_count > 0 ||
    counts.rejected_count > 0 ||
    counts.contracts_signed_count > 0 ||
    counts.training_attended_count > 0 ||
    counts.work_started_count > 0 ||
    counts.did_not_start_count > 0 ||
    counts.retained_30d_count > 0 ||
    counts.left_before_30d_count > 0 ||
    counts.retention_matured_count > 0 ||
    counts.speed_sample_count > 0
  );
}

function computePercentMetric<K extends MetricKey>(
  key: K,
  numerator: number,
  denominator: number,
): MetricResult<K> {
  const safeNumerator = toSafeCount(numerator);
  const safeDenominator = toSafeCount(denominator);

  if (safeDenominator <= 0) {
    return {
      key,
      score: null,
      numerator: safeNumerator,
      denominator: 0,
      rawRatePct: null,
      hasData: false,
      unit: "percent",
    };
  }

  const rawRatePct = (safeNumerator / safeDenominator) * 100;
  return {
    key,
    score: clampScore(rawRatePct, 0, 100),
    numerator: safeNumerator,
    denominator: safeDenominator,
    rawRatePct,
    hasData: true,
    unit: "percent",
  };
}

export function computeVolumeMetric(
  counts: FunnelCounts,
  targets: ScoreTargets,
  periodMonths = 1,
): MetricResult<"volume"> {
  const safeMonths =
    typeof periodMonths === "number" && Number.isFinite(periodMonths) && periodMonths > 0
      ? periodMonths
      : 1;

  const registered = toSafeCount(counts.registered_count);
  const calls = toSafeCount(counts.calls_count);
  const leadsTarget =
    Number.isFinite(targets.monthly_leads) && targets.monthly_leads > 0
      ? targets.monthly_leads * safeMonths
      : 0;
  const callsTarget =
    Number.isFinite(targets.monthly_calls) && targets.monthly_calls > 0
      ? targets.monthly_calls * safeMonths
      : 0;

  const hasActivity = registered > 0 || calls > 0;
  const leadsRawPct = leadsTarget > 0 ? (registered / leadsTarget) * 100 : null;
  const callsRawPct = callsTarget > 0 ? (calls / callsTarget) * 100 : null;

  let score: number | null = null;
  let rawRatePct: number | null = null;

  if (hasActivity) {
    if (leadsRawPct !== null && callsRawPct !== null) {
      rawRatePct = (leadsRawPct + callsRawPct) / 2;
      score = (clampScore(leadsRawPct, 0, 100) + clampScore(callsRawPct, 0, 100)) / 2;
    } else if (leadsRawPct !== null) {
      rawRatePct = leadsRawPct;
      score = clampScore(leadsRawPct, 0, 100);
    } else if (callsRawPct !== null) {
      rawRatePct = callsRawPct;
      score = clampScore(callsRawPct, 0, 100);
    }
  }

  return {
    key: "volume",
    score,
    numerator: registered + calls,
    denominator: leadsTarget + callsTarget,
    rawRatePct: score !== null ? rawRatePct : null,
    hasData: score !== null,
    unit: "volume",
  };
}

export function computeReachRateMetric(counts: FunnelCounts): MetricResult<"reach_rate"> {
  return computePercentMetric("reach_rate", counts.answered_calls_count, counts.calls_count);
}

export function computeShowRateMetric(counts: FunnelCounts): MetricResult<"show_rate"> {
  return computePercentMetric(
    "show_rate",
    counts.interviews_attended_count,
    counts.interviews_scheduled_count,
  );
}

export function computeAcceptanceMetric(counts: FunnelCounts): MetricResult<"acceptance"> {
  return computePercentMetric(
    "acceptance",
    counts.accepted_count,
    counts.interviews_attended_count,
  );
}

export function computeScreeningQualityMetric(
  counts: FunnelCounts,
): MetricResult<"screening_quality"> {
  return computePercentMetric(
    "screening_quality",
    counts.accepted_count,
    counts.sent_to_manager_count,
  );
}

export function computeContractsMetric(counts: FunnelCounts): MetricResult<"contracts"> {
  return computePercentMetric("contracts", counts.contracts_signed_count, counts.accepted_count);
}

export function computeRetentionMetric(counts: FunnelCounts): RetentionMetricResult {
  const base = computePercentMetric(
    "retention_30",
    counts.retained_30d_count,
    counts.retention_matured_count,
  );
  const retentionPending =
    toSafeCount(counts.work_started_count) > 0 && toSafeCount(counts.retention_matured_count) === 0;

  return {
    ...base,
    retentionPending,
  };
}

export function computeSpeedMetric(
  counts: FunnelCounts,
  targets: ScoreTargets,
): MetricResult<"speed"> {
  const speedDaysSum = toSafeCount(counts.speed_days_sum);
  const sampleCount = toSafeCount(counts.speed_sample_count);
  const targetDays =
    Number.isFinite(targets.speed_days_single) && targets.speed_days_single > 0
      ? targets.speed_days_single
      : 0;

  if (sampleCount <= 0 || targetDays <= 0) {
    return {
      key: "speed",
      score: null,
      numerator: speedDaysSum,
      denominator: sampleCount,
      rawRatePct: null,
      hasData: false,
      unit: "days",
    };
  }

  const avgDays = speedDaysSum / sampleCount;
  const score = avgDays <= targetDays ? 100 : clampScore((targetDays / avgDays) * 100, 0, 100);

  return {
    key: "speed",
    score,
    numerator: speedDaysSum,
    denominator: sampleCount,
    rawRatePct: null,
    hasData: true,
    unit: "days",
  };
}

export function computeBehaviorMetric(behaviorScore?: number | null): MetricResult<"behavior"> {
  const hasData = typeof behaviorScore === "number" && Number.isFinite(behaviorScore);
  const score = hasData ? clampScore(behaviorScore, 0, 100) : null;

  return {
    key: "behavior",
    score,
    numerator: score ?? 0,
    denominator: hasData ? 100 : 0,
    rawRatePct: null,
    hasData,
    unit: "points",
  };
}
