import { z } from "zod";
import type { Enums, Json } from "@/types/database.types";

export const BULK_WEIGHT_KEYS = [
  "volume",
  "show_rate",
  "acceptance",
  "contracts",
  "retention_30",
  "behavior",
] as const;

export const SINGLE_WEIGHT_KEYS = [
  "screening_quality",
  "show_rate",
  "contracts",
  "retention_30",
  "speed",
  "behavior",
] as const;

export const LEADERBOARD_MODES = ["full", "top3_me"] as const;
export const JOB_LEVELS = ["employee", "team_lead", "manager"] as const;
export const DECISION_TRACKS = ["recruiter", "manager"] as const;
export const VOLUME_TYPES = ["bulk", "single"] as const;

export type BulkWeightKey = (typeof BULK_WEIGHT_KEYS)[number];
export type SingleWeightKey = (typeof SINGLE_WEIGHT_KEYS)[number];
export type LeaderboardMode = (typeof LEADERBOARD_MODES)[number];
export type JobLevel = Enums<"job_level">;
export type DecisionTrack = Enums<"decision_track">;
export type VolumeType = Enums<"volume_type">;

export type BulkWeights = Record<BulkWeightKey, number>;
export type SingleWeights = Record<SingleWeightKey, number>;

export interface ScoreTargets {
  monthly_leads: number;
  monthly_calls: number;
  speed_days_single: number;
}

export interface SystemSettingsData {
  score_weights_bulk: BulkWeights;
  score_weights_single: SingleWeights;
  score_targets: ScoreTargets;
  min_sample: number;
  claim_window_days: number;
  retention_days: number;
  leaderboard_mode: LeaderboardMode;
}

export interface JobFamilyItem {
  id: string;
  name_ar: string;
  name_en: string;
  sort_order: number;
  created_at: string;
}

export interface JobCatalogItem {
  id: string;
  title_ar: string;
  title_en: string;
  family_id: string;
  level: JobLevel;
  decision_track: DecisionTrack;
  volume_type: VolumeType;
  is_active: boolean;
  created_at: string;
}

export interface SourceCatalogItem {
  id: string;
  name_ar: string;
  name_en: string;
  is_active: boolean;
  created_at: string;
}

export const DEFAULT_BULK_WEIGHTS: BulkWeights = {
  volume: 15,
  show_rate: 15,
  acceptance: 15,
  contracts: 20,
  retention_30: 25,
  behavior: 10,
};

export const DEFAULT_SINGLE_WEIGHTS: SingleWeights = {
  screening_quality: 25,
  show_rate: 10,
  contracts: 15,
  retention_30: 25,
  speed: 15,
  behavior: 10,
};

export const DEFAULT_SCORE_TARGETS: ScoreTargets = {
  monthly_leads: 60,
  monthly_calls: 180,
  speed_days_single: 21,
};

export const DEFAULT_SYSTEM_SETTINGS: SystemSettingsData = {
  score_weights_bulk: { ...DEFAULT_BULK_WEIGHTS },
  score_weights_single: { ...DEFAULT_SINGLE_WEIGHTS },
  score_targets: { ...DEFAULT_SCORE_TARGETS },
  min_sample: 5,
  claim_window_days: 14,
  retention_days: 30,
  leaderboard_mode: "full",
};

/** Converts Arabic-Indic (٠-٩) and Eastern Arabic (۰-۹) digits to Western ASCII 0-9. */
export function normalizeAsciiDigits(raw: string): string {
  return raw
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0));
}

/**
 * Parses a non-negative integer string after normalizing Arabic-Indic digits.
 * Returns `Number.NaN` for empty or non-integer inputs so Zod validation rejects cleanly.
 */
export function parseIntegerInput(raw: string): number {
  const normalized = normalizeAsciiDigits(raw).trim();
  if (!/^\d+$/.test(normalized)) {
    return Number.NaN;
  }
  return Number(normalized);
}

/** Sums numeric weights for a weight map. */
export function sumWeights(weights: Record<string, number>): number {
  let total = 0;
  for (const value of Object.values(weights)) {
    if (Number.isFinite(value)) {
      total += value;
    }
  }
  return total;
}

const weightValueSchema = z
  .number({ message: "weightInvalid" })
  .int("weightInvalid")
  .min(0, "weightInvalid")
  .max(100, "weightInvalid");

export const bulkWeightsSchema = z
  .object({
    volume: weightValueSchema,
    show_rate: weightValueSchema,
    acceptance: weightValueSchema,
    contracts: weightValueSchema,
    retention_30: weightValueSchema,
    behavior: weightValueSchema,
  })
  .refine((data) => sumWeights(data) === 100, {
    message: "bulkSumInvalid",
    path: ["_sum"],
  });

export const singleWeightsSchema = z
  .object({
    screening_quality: weightValueSchema,
    show_rate: weightValueSchema,
    contracts: weightValueSchema,
    retention_30: weightValueSchema,
    speed: weightValueSchema,
    behavior: weightValueSchema,
  })
  .refine((data) => sumWeights(data) === 100, {
    message: "singleSumInvalid",
    path: ["_sum"],
  });

export const saveWeightsSchema = z.object({
  bulk: bulkWeightsSchema,
  single: singleWeightsSchema,
});

export type SaveWeightsInput = z.input<typeof saveWeightsSchema>;

export const scoreTargetsSchema = z.object({
  monthly_leads: z
    .number({ message: "monthlyLeadsInvalid" })
    .int("monthlyLeadsInvalid")
    .min(1, "monthlyLeadsInvalid"),
  monthly_calls: z
    .number({ message: "monthlyCallsInvalid" })
    .int("monthlyCallsInvalid")
    .min(1, "monthlyCallsInvalid"),
  speed_days_single: z
    .number({ message: "speedDaysInvalid" })
    .int("speedDaysInvalid")
    .min(1, "speedDaysInvalid"),
});

export const saveTargetsRulesSchema = z.object({
  score_targets: scoreTargetsSchema,
  min_sample: z
    .number({ message: "minSampleInvalid" })
    .int("minSampleInvalid")
    .min(1, "minSampleInvalid")
    .max(100, "minSampleInvalid"),
  claim_window_days: z
    .number({ message: "claimWindowDaysInvalid" })
    .int("claimWindowDaysInvalid")
    .min(0, "claimWindowDaysInvalid")
    .max(365, "claimWindowDaysInvalid"),
  retention_days: z
    .number({ message: "retentionDaysInvalid" })
    .int("retentionDaysInvalid")
    .min(1, "retentionDaysInvalid")
    .max(365, "retentionDaysInvalid"),
  leaderboard_mode: z.enum(LEADERBOARD_MODES, { message: "leaderboardModeInvalid" }),
});

export type SaveTargetsRulesInput = z.input<typeof saveTargetsRulesSchema>;

export const saveOperationalTargetsSchema = z.object({
  monthly_leads: z
    .number({ message: "monthlyLeadsInvalid" })
    .int("monthlyLeadsInvalid")
    .min(1, "monthlyLeadsInvalid"),
  monthly_calls: z
    .number({ message: "monthlyCallsInvalid" })
    .int("monthlyCallsInvalid")
    .min(1, "monthlyCallsInvalid"),
  claim_window_days: z
    .number({ message: "claimWindowDaysInvalid" })
    .int("claimWindowDaysInvalid")
    .min(0, "claimWindowDaysInvalid")
    .max(365, "claimWindowDaysInvalid"),
});

export type SaveOperationalTargetsInput = z.input<typeof saveOperationalTargetsSchema>;

export const createJobFamilySchema = z.object({
  name_ar: z.string().trim().min(2, "nameArInvalid").max(80, "nameArInvalid"),
  name_en: z.string().trim().min(2, "nameEnInvalid").max(80, "nameEnInvalid"),
  sort_order: z
    .number({ message: "sortOrderInvalid" })
    .int("sortOrderInvalid")
    .min(0, "sortOrderInvalid")
    .max(9999, "sortOrderInvalid"),
});

export type CreateJobFamilyInput = z.input<typeof createJobFamilySchema>;

export const updateJobFamilySchema = createJobFamilySchema.extend({
  id: z.string().uuid("familyIdInvalid"),
});

export type UpdateJobFamilyInput = z.input<typeof updateJobFamilySchema>;

export const upsertJobSchema = z.object({
  id: z.string().uuid("jobIdInvalid").optional(),
  title_ar: z.string().trim().min(2, "titleArInvalid").max(100, "titleArInvalid"),
  title_en: z.string().trim().min(2, "titleEnInvalid").max(100, "titleEnInvalid"),
  family_id: z.string().uuid("familyIdInvalid"),
  level: z.enum(JOB_LEVELS, { message: "levelInvalid" }),
  decision_track: z.enum(DECISION_TRACKS, { message: "decisionTrackInvalid" }),
  volume_type: z.enum(VOLUME_TYPES, { message: "volumeTypeInvalid" }),
  is_active: z.boolean().default(true),
});

export type UpsertJobInput = z.input<typeof upsertJobSchema>;

export const toggleJobActiveSchema = z.object({
  id: z.string().uuid("jobIdInvalid"),
  is_active: z.boolean(),
});

export type ToggleJobActiveInput = z.input<typeof toggleJobActiveSchema>;

export const upsertSourceSchema = z.object({
  id: z.string().uuid("sourceIdInvalid").optional(),
  name_ar: z.string().trim().min(2, "nameArInvalid").max(80, "nameArInvalid"),
  name_en: z.string().trim().min(2, "nameEnInvalid").max(80, "nameEnInvalid"),
  is_active: z.boolean().default(true),
});

export type UpsertSourceInput = z.input<typeof upsertSourceSchema>;

export const toggleSourceActiveSchema = z.object({
  id: z.string().uuid("sourceIdInvalid"),
  is_active: z.boolean(),
});

export type ToggleSourceActiveInput = z.input<typeof toggleSourceActiveSchema>;

function parseNumericSetting(raw: Json | undefined): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw;
  }
  if (typeof raw === "string") {
    const parsed = parseIntegerInput(raw);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

/**
 * Extracts typed system settings from `public.settings` rows, safely falling back
 * to PRD defaults when any key is absent or invalid.
 */
export function parseSettingsRows(
  rows: ReadonlyArray<{ key: string; value: Json }>,
): SystemSettingsData {
  const map = new Map<string, Json>();
  for (const row of rows) {
    map.set(row.key, row.value);
  }

  const bulkParsed = bulkWeightsSchema.safeParse(map.get("score_weights_bulk"));
  const singleParsed = singleWeightsSchema.safeParse(map.get("score_weights_single"));
  const targetsParsed = scoreTargetsSchema.safeParse(map.get("score_targets"));

  const minSampleRaw = parseNumericSetting(map.get("min_sample"));
  const minSampleParsed = z.number().int().min(1).max(100).safeParse(minSampleRaw);

  const claimWindowRaw = parseNumericSetting(map.get("claim_window_days"));
  const claimWindowParsed = z.number().int().min(0).max(365).safeParse(claimWindowRaw);

  const retentionDaysRaw = parseNumericSetting(map.get("retention_days"));
  const retentionDaysParsed = z.number().int().min(1).max(365).safeParse(retentionDaysRaw);

  const leaderboardParsed = z.enum(LEADERBOARD_MODES).safeParse(map.get("leaderboard_mode"));

  return {
    score_weights_bulk: bulkParsed.success ? bulkParsed.data : { ...DEFAULT_BULK_WEIGHTS },
    score_weights_single: singleParsed.success ? singleParsed.data : { ...DEFAULT_SINGLE_WEIGHTS },
    score_targets: targetsParsed.success ? targetsParsed.data : { ...DEFAULT_SCORE_TARGETS },
    min_sample: minSampleParsed.success ? minSampleParsed.data : DEFAULT_SYSTEM_SETTINGS.min_sample,
    claim_window_days: claimWindowParsed.success
      ? claimWindowParsed.data
      : DEFAULT_SYSTEM_SETTINGS.claim_window_days,
    retention_days: retentionDaysParsed.success
      ? retentionDaysParsed.data
      : DEFAULT_SYSTEM_SETTINGS.retention_days,
    leaderboard_mode: leaderboardParsed.success
      ? leaderboardParsed.data
      : DEFAULT_SYSTEM_SETTINGS.leaderboard_mode,
  };
}

/** Sorts job families by ascending `sort_order` with Arabic name tie-breaker. */
export function sortJobFamilies(families: ReadonlyArray<JobFamilyItem>): JobFamilyItem[] {
  return [...families].sort((a, b) => {
    if (a.sort_order !== b.sort_order) {
      return a.sort_order - b.sort_order;
    }
    return a.name_ar.localeCompare(b.name_ar, "ar");
  });
}
