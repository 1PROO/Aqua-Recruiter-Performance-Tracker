export type TrackType = "bulk" | "single";

export type BulkMetricKey =
  "volume" | "show_rate" | "acceptance" | "contracts" | "retention_30" | "behavior";

export type SingleMetricKey =
  "screening_quality" | "show_rate" | "contracts" | "retention_30" | "speed" | "behavior";

export type InformationalMetricKey = "reach_rate";

export type MetricKey = BulkMetricKey | SingleMetricKey | InformationalMetricKey;

export type MetricUnit = "percent" | "volume" | "days" | "points";

export type LeaderboardMode = "full" | "top3_plus_me";

export interface BulkWeights {
  volume: number;
  show_rate: number;
  acceptance: number;
  contracts: number;
  retention_30: number;
  behavior: number;
}

export interface SingleWeights {
  screening_quality: number;
  show_rate: number;
  contracts: number;
  retention_30: number;
  speed: number;
  behavior: number;
}

export interface ScoreTargets {
  monthly_leads: number;
  monthly_calls: number;
  speed_days_single: number;
}

export interface ScoringConfig {
  bulkWeights: BulkWeights;
  singleWeights: SingleWeights;
  targets: ScoreTargets;
  minSample: number;
  claimWindowDays: number;
  retentionDays: number;
  leaderboardMode: LeaderboardMode;
}

export interface SettingRowInput {
  key: string;
  value: unknown;
}

export interface FunnelCounts {
  registered_count: number;
  calls_count: number;
  answered_calls_count: number;
  interviews_scheduled_count: number;
  interviews_attended_count: number;
  no_show_count: number;
  sent_to_manager_count: number;
  accepted_count: number;
  rejected_count: number;
  contracts_signed_count: number;
  training_attended_count: number;
  work_started_count: number;
  did_not_start_count: number;
  retained_30d_count: number;
  left_before_30d_count: number;
  retention_matured_count: number;
  speed_days_sum: number;
  speed_sample_count: number;
}

export type FunnelRowInput = Partial<{
  [K in keyof FunnelCounts]: number | null | undefined;
}>;

export interface MetricResult<K extends MetricKey = MetricKey> {
  key: K;
  score: number | null;
  numerator: number;
  denominator: number;
  rawRatePct: number | null;
  hasData: boolean;
  unit: MetricUnit;
}

export interface RetentionMetricResult extends MetricResult<"retention_30"> {
  retentionPending: boolean;
}

export interface WeightedMetricResult<K extends MetricKey = MetricKey> extends MetricResult<K> {
  configuredWeight: number;
  effectiveWeight: number;
  included: boolean;
}

export interface TrackScoreResult {
  track: TrackType;
  score: number | null;
  isProvisional: boolean;
  hasSufficientSample: boolean;
  sampleCount: number;
  minSample: number;
  retentionPending: boolean;
  metrics: WeightedMetricResult[];
  excludedMetrics: MetricKey[];
  informationalMetrics: MetricResult[];
  counts: FunnelCounts;
}

export interface RecruiterScoreResult {
  score: number | null;
  isProvisional: boolean;
  hasSufficientSample: boolean;
  sampleCount: number;
  minSample: number;
  retentionPending: boolean;
  activeTracks: TrackType[];
  bulk: TrackScoreResult;
  single: TrackScoreResult;
  totalCounts: FunnelCounts;
  behaviorScore: number | null;
}

export interface ScoreTrackInput {
  counts: FunnelCounts;
  track: TrackType;
  behaviorScore?: number | null;
  config?: ScoringConfig;
  periodMonths?: number;
}

export interface ComputeRecruiterScoreInput {
  bulkCounts?: FunnelCounts | null;
  singleCounts?: FunnelCounts | null;
  behaviorScore?: number | null;
  config?: ScoringConfig;
  periodMonths?: number;
}
