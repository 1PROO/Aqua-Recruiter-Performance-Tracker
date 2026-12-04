import type {
  BulkWeights,
  LeaderboardMode,
  ScoreTargets,
  ScoringConfig,
  SettingRowInput,
  SingleWeights,
} from "./types";

export const DEFAULT_BULK_WEIGHTS: Readonly<BulkWeights> = Object.freeze({
  volume: 15,
  show_rate: 15,
  acceptance: 15,
  contracts: 20,
  retention_30: 25,
  behavior: 10,
});

export const DEFAULT_SINGLE_WEIGHTS: Readonly<SingleWeights> = Object.freeze({
  screening_quality: 25,
  show_rate: 10,
  contracts: 15,
  retention_30: 25,
  speed: 15,
  behavior: 10,
});

export const DEFAULT_SCORE_TARGETS: Readonly<ScoreTargets> = Object.freeze({
  monthly_leads: 60,
  monthly_calls: 180,
  speed_days_single: 21,
});

export const DEFAULT_MIN_SAMPLE = 5;
export const DEFAULT_CLAIM_WINDOW_DAYS = 14;
export const DEFAULT_RETENTION_DAYS = 30;
export const DEFAULT_LEADERBOARD_MODE: LeaderboardMode = "full";

export const DEFAULT_SCORING_CONFIG: Readonly<ScoringConfig> = Object.freeze({
  bulkWeights: DEFAULT_BULK_WEIGHTS,
  singleWeights: DEFAULT_SINGLE_WEIGHTS,
  targets: DEFAULT_SCORE_TARGETS,
  minSample: DEFAULT_MIN_SAMPLE,
  claimWindowDays: DEFAULT_CLAIM_WINDOW_DAYS,
  retentionDays: DEFAULT_RETENTION_DAYS,
  leaderboardMode: DEFAULT_LEADERBOARD_MODE,
});

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseNonNegativeNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;
}

function parsePositiveNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : fallback;
}

function parsePositiveInt(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 1
    ? Math.floor(value)
    : fallback;
}

function parseBulkWeights(raw: unknown): BulkWeights {
  if (!isPlainObject(raw)) {
    return { ...DEFAULT_BULK_WEIGHTS };
  }

  return {
    volume: parseNonNegativeNumber(raw.volume, DEFAULT_BULK_WEIGHTS.volume),
    show_rate: parseNonNegativeNumber(raw.show_rate, DEFAULT_BULK_WEIGHTS.show_rate),
    acceptance: parseNonNegativeNumber(raw.acceptance, DEFAULT_BULK_WEIGHTS.acceptance),
    contracts: parseNonNegativeNumber(raw.contracts, DEFAULT_BULK_WEIGHTS.contracts),
    retention_30: parseNonNegativeNumber(raw.retention_30, DEFAULT_BULK_WEIGHTS.retention_30),
    behavior: parseNonNegativeNumber(raw.behavior, DEFAULT_BULK_WEIGHTS.behavior),
  };
}

function parseSingleWeights(raw: unknown): SingleWeights {
  if (!isPlainObject(raw)) {
    return { ...DEFAULT_SINGLE_WEIGHTS };
  }

  return {
    screening_quality: parseNonNegativeNumber(
      raw.screening_quality,
      DEFAULT_SINGLE_WEIGHTS.screening_quality,
    ),
    show_rate: parseNonNegativeNumber(raw.show_rate, DEFAULT_SINGLE_WEIGHTS.show_rate),
    contracts: parseNonNegativeNumber(raw.contracts, DEFAULT_SINGLE_WEIGHTS.contracts),
    retention_30: parseNonNegativeNumber(raw.retention_30, DEFAULT_SINGLE_WEIGHTS.retention_30),
    speed: parseNonNegativeNumber(raw.speed, DEFAULT_SINGLE_WEIGHTS.speed),
    behavior: parseNonNegativeNumber(raw.behavior, DEFAULT_SINGLE_WEIGHTS.behavior),
  };
}

function parseScoreTargets(raw: unknown): ScoreTargets {
  if (!isPlainObject(raw)) {
    return { ...DEFAULT_SCORE_TARGETS };
  }

  return {
    monthly_leads: parsePositiveNumber(raw.monthly_leads, DEFAULT_SCORE_TARGETS.monthly_leads),
    monthly_calls: parsePositiveNumber(raw.monthly_calls, DEFAULT_SCORE_TARGETS.monthly_calls),
    speed_days_single: parsePositiveNumber(
      raw.speed_days_single,
      DEFAULT_SCORE_TARGETS.speed_days_single,
    ),
  };
}

export function parseLeaderboardMode(raw: unknown): LeaderboardMode {
  if (raw === "full") {
    return "full";
  }
  if (raw === "top3_plus_me" || raw === "top3_me") {
    return "top3_plus_me";
  }
  return DEFAULT_LEADERBOARD_MODE;
}

/**
 * Safely parses JSONB settings rows from `public.settings` into a validated `ScoringConfig`,
 * falling back per-field to seed defaults when values are missing or malformed.
 */
export function parseScoringConfig(
  settingsRows?: readonly SettingRowInput[] | Record<string, unknown> | null,
): ScoringConfig {
  const settingsMap = new Map<string, unknown>();

  if (Array.isArray(settingsRows)) {
    for (const row of settingsRows) {
      if (row && typeof row.key === "string") {
        settingsMap.set(row.key, row.value);
      }
    }
  } else if (isPlainObject(settingsRows)) {
    for (const [key, value] of Object.entries(settingsRows)) {
      settingsMap.set(key, value);
    }
  }

  return {
    bulkWeights: parseBulkWeights(settingsMap.get("score_weights_bulk")),
    singleWeights: parseSingleWeights(settingsMap.get("score_weights_single")),
    targets: parseScoreTargets(settingsMap.get("score_targets")),
    minSample: parsePositiveInt(settingsMap.get("min_sample"), DEFAULT_MIN_SAMPLE),
    claimWindowDays: parsePositiveInt(
      settingsMap.get("claim_window_days"),
      DEFAULT_CLAIM_WINDOW_DAYS,
    ),
    retentionDays: parsePositiveInt(settingsMap.get("retention_days"), DEFAULT_RETENTION_DAYS),
    leaderboardMode: parseLeaderboardMode(settingsMap.get("leaderboard_mode")),
  };
}
