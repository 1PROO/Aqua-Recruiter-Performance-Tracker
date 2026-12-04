export {
  DEFAULT_BULK_WEIGHTS,
  DEFAULT_CLAIM_WINDOW_DAYS,
  DEFAULT_LEADERBOARD_MODE,
  DEFAULT_MIN_SAMPLE,
  DEFAULT_RETENTION_DAYS,
  DEFAULT_SCORE_TARGETS,
  DEFAULT_SCORING_CONFIG,
  DEFAULT_SINGLE_WEIGHTS,
  parseScoringConfig,
} from "./weights";

export {
  aggregateFunnelCounts,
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
  hasFunnelActivity,
} from "./metrics";

export { computeRecruiterScore, scoreTrackFunnel } from "./engine";

export {
  computeMonthlyBadges,
  getBadgesForRecruiter,
  MONTHLY_BADGE_IDS,
  type MonthlyBadgeAward,
  type MonthlyBadgeId,
  type MonthlyBadgeInputEntry,
} from "./badges";

export {
  buildRecommendationsByFamily,
  DEFAULT_RECOMMENDATION_LIMIT,
  getTopRecruiterRecommendations,
  recommendRecruitersForFamily,
  type BuildRecommendationsByFamilyInput,
  type NumericLookup,
  type RecommendationFunnelRow,
  type RecommendationReasonCode,
  type RecommendationRecruiterInput,
  type RecommendRecruitersForFamilyInput,
  type RecruiterRecommendation,
} from "./recommendations";

export type {
  BulkMetricKey,
  BulkWeights,
  ComputeRecruiterScoreInput,
  FunnelCounts,
  FunnelRowInput,
  InformationalMetricKey,
  LeaderboardMode,
  MetricKey,
  MetricResult,
  MetricUnit,
  RecruiterScoreResult,
  ScoreTargets,
  ScoreTrackInput,
  ScoringConfig,
  SettingRowInput,
  SingleMetricKey,
  SingleWeights,
  TrackScoreResult,
  TrackType,
  WeightedMetricResult,
} from "./types";
