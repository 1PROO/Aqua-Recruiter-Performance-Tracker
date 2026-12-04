import { describe, expect, it } from "vitest";
import {
  aggregateFunnelCounts,
  computeAcceptanceMetric,
  computeBehaviorMetric,
  computeContractsMetric,
  computeReachRateMetric,
  computeRecruiterScore,
  computeRetentionMetric,
  computeScreeningQualityMetric,
  computeShowRateMetric,
  computeSpeedMetric,
  computeVolumeMetric,
  DEFAULT_BULK_WEIGHTS,
  DEFAULT_CLAIM_WINDOW_DAYS,
  DEFAULT_LEADERBOARD_MODE,
  DEFAULT_MIN_SAMPLE,
  DEFAULT_RETENTION_DAYS,
  DEFAULT_SCORE_TARGETS,
  DEFAULT_SCORING_CONFIG,
  DEFAULT_SINGLE_WEIGHTS,
  EMPTY_FUNNEL_COUNTS,
  parseScoringConfig,
  scoreTrackFunnel,
  type FunnelCounts,
} from "./index";
import { parseLeaderboardMode } from "./weights";

function makeCounts(overrides: Partial<FunnelCounts> = {}): FunnelCounts {
  return {
    ...EMPTY_FUNNEL_COUNTS,
    ...overrides,
  };
}

describe("weights & parseScoringConfig", () => {
  it("matches exact seed.sql defaults", () => {
    expect(DEFAULT_BULK_WEIGHTS).toEqual({
      volume: 15,
      show_rate: 15,
      acceptance: 15,
      contracts: 20,
      retention_30: 25,
      behavior: 10,
    });
    expect(DEFAULT_SINGLE_WEIGHTS).toEqual({
      screening_quality: 25,
      show_rate: 10,
      contracts: 15,
      retention_30: 25,
      speed: 15,
      behavior: 10,
    });
    expect(DEFAULT_SCORE_TARGETS).toEqual({
      monthly_leads: 60,
      monthly_calls: 180,
      speed_days_single: 21,
    });
    expect(DEFAULT_MIN_SAMPLE).toBe(5);
    expect(DEFAULT_CLAIM_WINDOW_DAYS).toBe(14);
    expect(DEFAULT_RETENTION_DAYS).toBe(30);
    expect(DEFAULT_LEADERBOARD_MODE).toBe("full");
  });

  it("returns defaults when settingsRows is empty, null, or undefined", () => {
    expect(parseScoringConfig()).toEqual(DEFAULT_SCORING_CONFIG);
    expect(parseScoringConfig(null)).toEqual(DEFAULT_SCORING_CONFIG);
    expect(parseScoringConfig([])).toEqual(DEFAULT_SCORING_CONFIG);
  });

  it("parses valid settings rows", () => {
    const config = parseScoringConfig([
      {
        key: "score_weights_bulk",
        value: {
          volume: 20,
          show_rate: 10,
          acceptance: 15,
          contracts: 20,
          retention_30: 25,
          behavior: 10,
        },
      },
      {
        key: "score_weights_single",
        value: {
          screening_quality: 30,
          show_rate: 10,
          contracts: 15,
          retention_30: 20,
          speed: 15,
          behavior: 10,
        },
      },
      {
        key: "score_targets",
        value: {
          monthly_leads: 80,
          monthly_calls: 240,
          speed_days_single: 14,
        },
      },
      { key: "min_sample", value: 8 },
      { key: "claim_window_days", value: 21 },
      { key: "retention_days", value: 45 },
      { key: "leaderboard_mode", value: "top3_plus_me" },
    ]);

    expect(config.bulkWeights.volume).toBe(20);
    expect(config.singleWeights.screening_quality).toBe(30);
    expect(config.targets).toEqual({
      monthly_leads: 80,
      monthly_calls: 240,
      speed_days_single: 14,
    });
    expect(config.minSample).toBe(8);
    expect(config.claimWindowDays).toBe(21);
    expect(config.retentionDays).toBe(45);
    expect(config.leaderboardMode).toBe("top3_plus_me");
  });

  it("falls back per-field when settings rows contain malformed values", () => {
    const config = parseScoringConfig([
      {
        key: "score_weights_bulk",
        value: {
          volume: -10,
          show_rate: "invalid",
          acceptance: 22,
          contracts: Number.NaN,
          retention_30: null,
        },
      },
      { key: "score_weights_single", value: ["not", "an", "object"] },
      {
        key: "score_targets",
        value: {
          monthly_leads: 0,
          monthly_calls: 200,
          speed_days_single: -5,
        },
      },
      { key: "min_sample", value: 0 },
      { key: "claim_window_days", value: "14" },
      { key: "retention_days", value: Number.POSITIVE_INFINITY },
      { key: "leaderboard_mode", value: "unknown_mode" },
    ]);

    expect(config.bulkWeights).toEqual({
      ...DEFAULT_BULK_WEIGHTS,
      acceptance: 22,
    });
    expect(config.singleWeights).toEqual(DEFAULT_SINGLE_WEIGHTS);
    expect(config.targets).toEqual({
      monthly_leads: DEFAULT_SCORE_TARGETS.monthly_leads,
      monthly_calls: 200,
      speed_days_single: DEFAULT_SCORE_TARGETS.speed_days_single,
    });
    expect(config.minSample).toBe(DEFAULT_MIN_SAMPLE);
    expect(config.claimWindowDays).toBe(DEFAULT_CLAIM_WINDOW_DAYS);
    expect(config.retentionDays).toBe(DEFAULT_RETENTION_DAYS);
    expect(config.leaderboardMode).toBe("full");
  });

  it("normalizes both top3_me and top3_plus_me to top3_plus_me", () => {
    expect(parseLeaderboardMode("top3_me")).toBe("top3_plus_me");
    expect(parseLeaderboardMode("top3_plus_me")).toBe("top3_plus_me");
    expect(parseLeaderboardMode("full")).toBe("full");
    expect(parseLeaderboardMode("other")).toBe("full");

    expect(parseScoringConfig([{ key: "leaderboard_mode", value: "top3_me" }]).leaderboardMode).toBe(
      "top3_plus_me",
    );
    expect(
      parseScoringConfig([{ key: "leaderboard_mode", value: "top3_plus_me" }]).leaderboardMode,
    ).toBe("top3_plus_me");
  });
});

describe("aggregateFunnelCounts", () => {
  it("sums partial view rows safely and ignores null/negative entries", () => {
    const total = aggregateFunnelCounts([
      {
        registered_count: 10,
        calls_count: 30,
        answered_calls_count: 20,
        interviews_scheduled_count: 8,
        interviews_attended_count: 6,
        accepted_count: 4,
        contracts_signed_count: 3,
        retained_30d_count: null,
        retention_matured_count: 2,
        speed_days_sum: 25.5,
        speed_sample_count: 2,
      },
      {
        registered_count: 5,
        calls_count: 15,
        answered_calls_count: 10,
        interviews_scheduled_count: 2,
        interviews_attended_count: 2,
        accepted_count: 2,
        contracts_signed_count: 1,
        retained_30d_count: 2,
        retention_matured_count: 2,
        speed_days_sum: -10,
        speed_sample_count: 1,
      },
      null,
    ]);

    expect(total.registered_count).toBe(15);
    expect(total.calls_count).toBe(45);
    expect(total.answered_calls_count).toBe(30);
    expect(total.interviews_scheduled_count).toBe(10);
    expect(total.interviews_attended_count).toBe(8);
    expect(total.accepted_count).toBe(6);
    expect(total.contracts_signed_count).toBe(4);
    expect(total.retained_30d_count).toBe(2);
    expect(total.retention_matured_count).toBe(4);
    expect(total.speed_days_sum).toBe(25.5);
    expect(total.speed_sample_count).toBe(3);
  });
});

describe("individual metrics", () => {
  it("computes volume with component capping at 100 and periodMonths scaling", () => {
    // 120 leads (200% -> capped 100), 90 calls (50%) => (100 + 50) / 2 = 75
    const capped = computeVolumeMetric(
      makeCounts({ registered_count: 120, calls_count: 90 }),
      DEFAULT_SCORE_TARGETS,
    );
    expect(capped.hasData).toBe(true);
    expect(capped.score).toBe(75);
    expect(capped.rawRatePct).toBe(125);
    expect(capped.unit).toBe("volume");

    // 2 months scaling: target becomes 120 leads and 360 calls
    const scaled = computeVolumeMetric(
      makeCounts({ registered_count: 60, calls_count: 180 }),
      DEFAULT_SCORE_TARGETS,
      2,
    );
    expect(scaled.score).toBe(50);

    // Zero activity
    const empty = computeVolumeMetric(EMPTY_FUNNEL_COUNTS, DEFAULT_SCORE_TARGETS);
    expect(empty.hasData).toBe(false);
    expect(empty.score).toBeNull();

    // Non-positive targets guarded safely
    const zeroTarget = computeVolumeMetric(makeCounts({ registered_count: 10, calls_count: 20 }), {
      monthly_leads: 0,
      monthly_calls: -1,
      speed_days_single: 21,
    });
    expect(zeroTarget.hasData).toBe(false);
    expect(zeroTarget.score).toBeNull();
  });

  it("handles zero denominators cleanly for ratio metrics", () => {
    const empty = EMPTY_FUNNEL_COUNTS;
    expect(computeReachRateMetric(empty)).toMatchObject({
      hasData: false,
      score: null,
      rawRatePct: null,
      denominator: 0,
    });
    expect(computeShowRateMetric(empty).hasData).toBe(false);
    expect(computeAcceptanceMetric(empty).hasData).toBe(false);
    expect(computeScreeningQualityMetric(empty).hasData).toBe(false);
    expect(computeContractsMetric(empty).hasData).toBe(false);
  });

  it("computes retention_30 and sets retentionPending when work started without matured hires", () => {
    const pending = computeRetentionMetric(
      makeCounts({ work_started_count: 3, retention_matured_count: 0 }),
    );
    expect(pending.hasData).toBe(false);
    expect(pending.score).toBeNull();
    expect(pending.retentionPending).toBe(true);

    const matured = computeRetentionMetric(
      makeCounts({ work_started_count: 4, retained_30d_count: 3, retention_matured_count: 4 }),
    );
    expect(matured.hasData).toBe(true);
    expect(matured.score).toBe(75);
    expect(matured.retentionPending).toBe(false);
  });

  it("computes speed scoring curve accurately", () => {
    // At or below target (14 <= 21) => 100
    const fast = computeSpeedMetric(
      makeCounts({ speed_days_sum: 28, speed_sample_count: 2 }),
      DEFAULT_SCORE_TARGETS,
    );
    expect(fast.hasData).toBe(true);
    expect(fast.score).toBe(100);
    expect(fast.unit).toBe("days");

    // Exact boundary (21 <= 21) => 100
    const exact = computeSpeedMetric(
      makeCounts({ speed_days_sum: 42, speed_sample_count: 2 }),
      DEFAULT_SCORE_TARGETS,
    );
    expect(exact.score).toBe(100);

    // Slower than target (avgDays = 42, target = 21) => (21 / 42) * 100 = 50
    const slow = computeSpeedMetric(
      makeCounts({ speed_days_sum: 84, speed_sample_count: 2 }),
      DEFAULT_SCORE_TARGETS,
    );
    expect(slow.score).toBe(50);

    // No samples => hasData: false
    const none = computeSpeedMetric(EMPTY_FUNNEL_COUNTS, DEFAULT_SCORE_TARGETS);
    expect(none.hasData).toBe(false);
    expect(none.score).toBeNull();
  });

  it("computes behavior metric and rejects non-finite inputs", () => {
    expect(computeBehaviorMetric(88)).toMatchObject({
      hasData: true,
      score: 88,
      unit: "points",
    });
    expect(computeBehaviorMetric(120).score).toBe(100);
    expect(computeBehaviorMetric(-5).score).toBe(0);
    expect(computeBehaviorMetric(null).hasData).toBe(false);
    expect(computeBehaviorMetric(undefined).hasData).toBe(false);
    expect(computeBehaviorMetric(Number.NaN).hasData).toBe(false);
  });
});

describe("scoreTrackFunnel", () => {
  it("computes exact bulk score when all metrics have data and sample >= minSample", () => {
    // volume: leads 60/60 (100), calls 90/180 (50) => 75 (weight 15)
    // show_rate: 8/10 = 80 (weight 15)
    // acceptance: 6/8 = 75 (weight 15)
    // contracts: 6/6 = 100 (weight 20)
    // retention_30: 4/5 = 80 (weight 25)
    // behavior: 90 (weight 10)
    // Weighted = 75*0.15 + 80*0.15 + 75*0.15 + 100*0.20 + 80*0.25 + 90*0.10
    //          = 11.25 + 12 + 11.25 + 20 + 20 + 9 = 83.5 -> 84
    const result = scoreTrackFunnel({
      track: "bulk",
      counts: makeCounts({
        registered_count: 60,
        calls_count: 90,
        answered_calls_count: 60,
        interviews_scheduled_count: 10,
        interviews_attended_count: 8,
        accepted_count: 6,
        contracts_signed_count: 6,
        work_started_count: 5,
        retained_30d_count: 4,
        retention_matured_count: 5,
      }),
      behaviorScore: 90,
      config: DEFAULT_SCORING_CONFIG,
    });

    expect(result.score).toBe(84);
    expect(result.isProvisional).toBe(false);
    expect(result.hasSufficientSample).toBe(true);
    expect(result.sampleCount).toBe(60);
    expect(result.excludedMetrics).toEqual([]);
    expect(result.retentionPending).toBe(false);

    const totalEffectiveWeight = result.metrics.reduce((sum, m) => sum + m.effectiveWeight, 0);
    expect(totalEffectiveWeight).toBeCloseTo(100, 6);
  });

  it("computes exact single score using screening_quality and speed", () => {
    // screening_quality: 4/5 = 80 (weight 25)
    // show_rate: 5/5 = 100 (weight 10)
    // contracts: 3/4 = 75 (weight 15)
    // retention_30: 2/2 = 100 (weight 25)
    // speed: avg 42 days vs 21 => 50 (weight 15)
    // behavior: 80 (weight 10)
    // Weighted = 80*0.25 + 100*0.10 + 75*0.15 + 100*0.25 + 50*0.15 + 80*0.10
    //          = 20 + 10 + 11.25 + 25 + 7.5 + 8 = 81.75 -> 82
    const result = scoreTrackFunnel({
      track: "single",
      counts: makeCounts({
        registered_count: 8,
        calls_count: 20,
        answered_calls_count: 15,
        interviews_scheduled_count: 5,
        interviews_attended_count: 5,
        sent_to_manager_count: 5,
        accepted_count: 4,
        contracts_signed_count: 3,
        work_started_count: 2,
        retained_30d_count: 2,
        retention_matured_count: 2,
        speed_days_sum: 84,
        speed_sample_count: 2,
      }),
      behaviorScore: 80,
      config: DEFAULT_SCORING_CONFIG,
    });

    expect(result.score).toBe(82);
    expect(result.isProvisional).toBe(false);
    expect(result.hasSufficientSample).toBe(true);
    expect(result.informationalMetrics.map((m) => m.key)).toEqual(["reach_rate", "acceptance"]);
  });

  it("re-normalizes weights and marks provisional when retention_30 and behavior are missing", () => {
    // Active bulk weights: volume(15) + show_rate(15) + acceptance(15) + contracts(20) = 65
    // Scores: volume = (30/60*100 + 90/180*100)/2 = 50
    //         show_rate = 4/5 = 80
    //         acceptance = 2/4 = 50
    //         contracts = 2/2 = 100
    // Weighted = (50*15 + 80*15 + 50*15 + 100*20) / 65 = (750 + 1200 + 750 + 2000) / 65 = 4700 / 65 = 72.307... -> 72
    const result = scoreTrackFunnel({
      track: "bulk",
      counts: makeCounts({
        registered_count: 30,
        calls_count: 90,
        interviews_scheduled_count: 5,
        interviews_attended_count: 4,
        accepted_count: 2,
        contracts_signed_count: 2,
        work_started_count: 2,
        retention_matured_count: 0,
      }),
      behaviorScore: null,
      config: DEFAULT_SCORING_CONFIG,
    });

    expect(result.score).toBe(72);
    expect(result.isProvisional).toBe(true);
    expect(result.hasSufficientSample).toBe(true);
    expect(result.retentionPending).toBe(true);
    expect(result.excludedMetrics).toEqual(["retention_30", "behavior"]);

    const volumeMetric = result.metrics.find((m) => m.key === "volume");
    expect(volumeMetric?.effectiveWeight).toBeCloseTo((15 / 65) * 100, 6);
    const totalEffectiveWeight = result.metrics.reduce((sum, m) => sum + m.effectiveWeight, 0);
    expect(totalEffectiveWeight).toBeCloseTo(100, 6);
  });

  it("enforces minimum sample rule even when all weighted metrics have data", () => {
    const result = scoreTrackFunnel({
      track: "single",
      counts: makeCounts({
        registered_count: 4, // < minSample 5
        interviews_scheduled_count: 4,
        interviews_attended_count: 4,
        sent_to_manager_count: 4,
        accepted_count: 4,
        contracts_signed_count: 4,
        work_started_count: 4,
        retained_30d_count: 4,
        retention_matured_count: 4,
        speed_days_sum: 40,
        speed_sample_count: 4,
      }),
      behaviorScore: 100,
      config: DEFAULT_SCORING_CONFIG,
    });

    expect(result.score).toBe(100);
    expect(result.excludedMetrics).toEqual([]);
    expect(result.hasSufficientSample).toBe(false);
    expect(result.isProvisional).toBe(true);
  });

  it("does not mark provisional if a zero-weight metric lacks data", () => {
    const customConfig = parseScoringConfig([
      {
        key: "score_weights_bulk",
        value: {
          volume: 20,
          show_rate: 20,
          acceptance: 20,
          contracts: 20,
          retention_30: 20,
          behavior: 0,
        },
      },
    ]);

    const result = scoreTrackFunnel({
      track: "bulk",
      counts: makeCounts({
        registered_count: 60,
        calls_count: 180,
        interviews_scheduled_count: 10,
        interviews_attended_count: 10,
        accepted_count: 10,
        contracts_signed_count: 10,
        retained_30d_count: 10,
        retention_matured_count: 10,
      }),
      behaviorScore: null,
      config: customConfig,
    });

    expect(result.score).toBe(100);
    expect(result.excludedMetrics).toEqual([]);
    expect(result.isProvisional).toBe(false);
  });

  it("returns null score when zero weighted metrics have data", () => {
    const result = scoreTrackFunnel({
      track: "bulk",
      counts: EMPTY_FUNNEL_COUNTS,
      behaviorScore: null,
    });

    expect(result.score).toBeNull();
    expect(result.hasSufficientSample).toBe(false);
    expect(result.isProvisional).toBe(true);
    expect(result.metrics.every((m) => m.effectiveWeight === 0 && !m.included)).toBe(true);
  });
});

describe("computeRecruiterScore", () => {
  it("uses only the active track for bulk-only recruiters without phantom single score", () => {
    const result = computeRecruiterScore({
      bulkCounts: makeCounts({
        registered_count: 60,
        calls_count: 180,
        interviews_scheduled_count: 10,
        interviews_attended_count: 10,
        accepted_count: 10,
        contracts_signed_count: 10,
        retained_30d_count: 10,
        retention_matured_count: 10,
      }),
      singleCounts: EMPTY_FUNNEL_COUNTS,
      behaviorScore: 100,
    });

    expect(result.activeTracks).toEqual(["bulk"]);
    expect(result.bulk.score).toBe(100);
    expect(result.single.score).toBeNull();
    expect(result.score).toBe(100);
    expect(result.isProvisional).toBe(false);
    expect(result.hasSufficientSample).toBe(true);
  });

  it("combines bulk and single track scores weighted by sample size", () => {
    // Bulk: 20 candidates, all 100 except volume: (20/60*100 + 60/180*100)/2 = 33.333...
    // Single: 5 candidates, 100 across all metrics
    const bulkCounts = makeCounts({
      registered_count: 20,
      calls_count: 60,
      interviews_scheduled_count: 10,
      interviews_attended_count: 10,
      accepted_count: 10,
      contracts_signed_count: 10,
      retained_30d_count: 10,
      retention_matured_count: 10,
    });
    const singleCounts = makeCounts({
      registered_count: 5,
      interviews_scheduled_count: 5,
      interviews_attended_count: 5,
      sent_to_manager_count: 5,
      accepted_count: 5,
      contracts_signed_count: 5,
      retained_30d_count: 5,
      retention_matured_count: 5,
      speed_days_sum: 50,
      speed_sample_count: 5,
    });

    const result = computeRecruiterScore({
      bulkCounts,
      singleCounts,
      behaviorScore: 100,
    });

    expect(result.activeTracks).toEqual(["bulk", "single"]);
    expect(result.bulk.score).toBe(90); // 100 - 15*(2/3) = 90
    expect(result.single.score).toBe(100);
    // Weighted by sampleCount: (90*20 + 100*5) / 25 = 2300 / 25 = 92
    expect(result.score).toBe(92);
    expect(result.sampleCount).toBe(25);
    expect(result.hasSufficientSample).toBe(true);
    expect(result.isProvisional).toBe(false);
  });

  it("returns null overall score when recruiter has no funnel activity", () => {
    const result = computeRecruiterScore({
      bulkCounts: null,
      singleCounts: null,
      behaviorScore: 85,
    });

    expect(result.activeTracks).toEqual([]);
    expect(result.score).toBeNull();
    expect(result.hasSufficientSample).toBe(false);
    expect(result.isProvisional).toBe(true);
    expect(result.behaviorScore).toBe(85);
  });
});
