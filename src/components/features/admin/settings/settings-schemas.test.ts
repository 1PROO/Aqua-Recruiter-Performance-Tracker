import { describe, expect, it } from "vitest";
import {
  createJobFamilySchema,
  DEFAULT_BULK_WEIGHTS,
  DEFAULT_SINGLE_WEIGHTS,
  DEFAULT_SYSTEM_SETTINGS,
  normalizeAsciiDigits,
  parseIntegerInput,
  parseSettingsRows,
  saveTargetsRulesSchema,
  saveWeightsSchema,
  sortJobFamilies,
  toggleJobActiveSchema,
  toggleSourceActiveSchema,
  updateJobFamilySchema,
  upsertJobSchema,
  upsertSourceSchema,
} from "./settings-schemas";

const VALID_UUID_1 = "11111111-1111-4111-8111-111111111111";
const VALID_UUID_2 = "22222222-2222-4222-8222-222222222222";

describe("settings-schemas", () => {
  describe("normalizeAsciiDigits & parseIntegerInput", () => {
    it("normalizes Arabic-Indic and Eastern Arabic numerals cleanly", () => {
      expect(normalizeAsciiDigits("٠١٢٣٤٥٦٧٨٩")).toBe("0123456789");
      expect(normalizeAsciiDigits("۰۱۲۳۴۵۶۷۸۹")).toBe("0123456789");
      expect(parseIntegerInput("  ٢٥ ")).toBe(25);
      expect(parseIntegerInput("0")).toBe(0);
    });

    it("returns NaN for empty, negative, or non-integer strings", () => {
      expect(Number.isNaN(parseIntegerInput(""))).toBe(true);
      expect(Number.isNaN(parseIntegerInput("   "))).toBe(true);
      expect(Number.isNaN(parseIntegerInput("-5"))).toBe(true);
      expect(Number.isNaN(parseIntegerInput("12.5"))).toBe(true);
      expect(Number.isNaN(parseIntegerInput("abc"))).toBe(true);
    });
  });

  describe("saveWeightsSchema", () => {
    it("accepts valid bulk and single weights summing to 100", () => {
      const parsed = saveWeightsSchema.safeParse({
        bulk: DEFAULT_BULK_WEIGHTS,
        single: DEFAULT_SINGLE_WEIGHTS,
      });
      expect(parsed.success).toBe(true);
    });

    it("rejects when bulk weights do not sum to 100", () => {
      const parsed = saveWeightsSchema.safeParse({
        bulk: { ...DEFAULT_BULK_WEIGHTS, volume: 16 },
        single: DEFAULT_SINGLE_WEIGHTS,
      });
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        expect(parsed.error.issues.some((i) => i.message === "bulkSumInvalid")).toBe(true);
      }
    });

    it("rejects when single weights do not sum to 100", () => {
      const parsed = saveWeightsSchema.safeParse({
        bulk: DEFAULT_BULK_WEIGHTS,
        single: { ...DEFAULT_SINGLE_WEIGHTS, speed: 10 },
      });
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        expect(parsed.error.issues.some((i) => i.message === "singleSumInvalid")).toBe(true);
      }
    });

    it("rejects negative, >100, or fractional weights", () => {
      const parsed = saveWeightsSchema.safeParse({
        bulk: {
          volume: -5,
          show_rate: 25,
          acceptance: 20,
          contracts: 20,
          retention_30: 30,
          behavior: 10,
        },
        single: { ...DEFAULT_SINGLE_WEIGHTS, speed: 15.5 },
      });
      expect(parsed.success).toBe(false);
    });
  });

  describe("saveTargetsRulesSchema", () => {
    it("accepts valid targets and rules including boundary values", () => {
      const parsed = saveTargetsRulesSchema.safeParse({
        score_targets: {
          monthly_leads: 1,
          monthly_calls: 200,
          speed_days_single: 14,
        },
        min_sample: 1,
        claim_window_days: 0,
        retention_days: 365,
        leaderboard_mode: "top3_me",
      });
      expect(parsed.success).toBe(true);
    });

    it("rejects out-of-range targets and rules", () => {
      const parsed = saveTargetsRulesSchema.safeParse({
        score_targets: {
          monthly_leads: 0,
          monthly_calls: 0,
          speed_days_single: 0,
        },
        min_sample: 101,
        claim_window_days: 366,
        retention_days: 0,
        leaderboard_mode: "hidden",
      });
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        expect(parsed.error.issues.length).toBeGreaterThanOrEqual(6);
      }
    });
  });

  describe("catalog & source schemas", () => {
    it("validates job family create and update schemas", () => {
      expect(
        createJobFamilySchema.safeParse({
          name_ar: "الصيانة والتركيبات",
          name_en: "Maintenance",
          sort_order: 1,
        }).success,
      ).toBe(true);

      expect(
        createJobFamilySchema.safeParse({
          name_ar: "أ",
          name_en: "A",
          sort_order: -1,
        }).success,
      ).toBe(false);

      expect(
        updateJobFamilySchema.safeParse({
          id: VALID_UUID_1,
          name_ar: "المبيعات",
          name_en: "Sales",
          sort_order: 2,
        }).success,
      ).toBe(true);

      expect(
        updateJobFamilySchema.safeParse({
          id: "bad-id",
          name_ar: "المبيعات",
          name_en: "Sales",
          sort_order: 2,
        }).success,
      ).toBe(false);
    });

    it("validates job upsert and toggle schemas", () => {
      expect(
        upsertJobSchema.safeParse({
          id: VALID_UUID_1,
          title_ar: "فني صيانة",
          title_en: "Maintenance Technician",
          family_id: VALID_UUID_2,
          level: "employee",
          decision_track: "recruiter",
          volume_type: "bulk",
          is_active: true,
        }).success,
      ).toBe(true);

      expect(
        upsertJobSchema.safeParse({
          title_ar: "ا",
          title_en: "X",
          family_id: "not-uuid",
          level: "intern",
          decision_track: "ceo",
          volume_type: "massive",
        }).success,
      ).toBe(false);

      expect(toggleJobActiveSchema.safeParse({ id: VALID_UUID_1, is_active: false }).success).toBe(
        true,
      );
    });

    it("validates source upsert and toggle schemas", () => {
      expect(
        upsertSourceSchema.safeParse({
          name_ar: "لينكدإن",
          name_en: "LinkedIn",
          is_active: true,
        }).success,
      ).toBe(true);

      expect(
        upsertSourceSchema.safeParse({
          id: "bad",
          name_ar: "ا",
          name_en: "X",
        }).success,
      ).toBe(false);

      expect(
        toggleSourceActiveSchema.safeParse({ id: VALID_UUID_1, is_active: true }).success,
      ).toBe(true);
    });
  });

  describe("parseSettingsRows & sortJobFamilies", () => {
    it("parses valid settings rows and falls back safely to defaults on missing/invalid entries", () => {
      const parsed = parseSettingsRows([
        { key: "score_weights_bulk", value: { volume: 20, show_rate: 15, acceptance: 15, contracts: 20, retention_30: 20, behavior: 10 } },
        { key: "min_sample", value: "8" },
        { key: "claim_window_days", value: 21 },
        { key: "retention_days", value: 45 },
        { key: "leaderboard_mode", value: "top3_me" },
        { key: "score_weights_single", value: { invalid: true } },
      ]);

      expect(parsed.score_weights_bulk.volume).toBe(20);
      expect(parsed.min_sample).toBe(8);
      expect(parsed.claim_window_days).toBe(21);
      expect(parsed.retention_days).toBe(45);
      expect(parsed.leaderboard_mode).toBe("top3_me");
      expect(parsed.score_weights_single).toEqual(DEFAULT_SYSTEM_SETTINGS.score_weights_single);
      expect(parsed.score_targets).toEqual(DEFAULT_SYSTEM_SETTINGS.score_targets);
    });

    it("sorts job families by ascending sort_order", () => {
      const sorted = sortJobFamilies([
        { id: "3", name_ar: "ج", name_en: "C", sort_order: 3, created_at: "2026-01-01" },
        { id: "1", name_ar: "أ", name_en: "A", sort_order: 1, created_at: "2026-01-01" },
        { id: "2", name_ar: "ب", name_en: "B", sort_order: 2, created_at: "2026-01-01" },
      ]);

      expect(sorted.map((item) => item.id)).toEqual(["1", "2", "3"]);
    });
  });
});
