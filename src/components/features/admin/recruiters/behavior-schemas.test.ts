import { describe, expect, it } from "vitest";
import {
  computeBehaviorSummary,
  formatCairoMonthLabel,
  getBehaviorScoreBadgeVariant,
  getCairoMonthKey,
  getRecentCairoMonths,
  monthKeyToDbDate,
  normalizeBehaviorDigits,
  resolveMonthParam,
  shiftMonthKey,
  upsertBehaviorRatingSchema,
  type BehaviorRatingRecord,
  type RecruiterBehaviorProfile,
} from "./behavior-schemas";

const VALID_UUID = "22222222-2222-4222-8222-222222222222";
const ADMIN_UUID = "11111111-1111-4111-8111-111111111111";

describe("behavior-schemas", () => {
  it("normalizes Arabic-Indic and Eastern Arabic digits to ASCII", () => {
    expect(normalizeBehaviorDigits("٠١٢٣٤٥٦٧٨٩")).toBe("0123456789");
    expect(normalizeBehaviorDigits("۰۱۲۳۴۵۶۷۸۹")).toBe("0123456789");
    expect(normalizeBehaviorDigits("٨٥")).toBe("85");
  });

  it("resolves Africa/Cairo month boundaries accurately", () => {
    // 2026-11-30T22:30:00Z is 2026-12-01T00:30:00+02:00 in Africa/Cairo
    const cairoDecInstant = new Date("2026-11-30T22:30:00Z");
    expect(getCairoMonthKey(cairoDecInstant)).toBe("2026-12");

    expect(resolveMonthParam("2026-10", cairoDecInstant)).toEqual({
      monthKey: "2026-10",
      monthDate: "2026-10-01",
    });
    expect(resolveMonthParam("2026-09-01", cairoDecInstant)).toEqual({
      monthKey: "2026-09",
      monthDate: "2026-09-01",
    });
    expect(resolveMonthParam("٢٠٢٦-٠٨", cairoDecInstant)).toEqual({
      monthKey: "2026-08",
      monthDate: "2026-08-01",
    });
    expect(resolveMonthParam("invalid-month", cairoDecInstant)).toEqual({
      monthKey: "2026-12",
      monthDate: "2026-12-01",
    });
    expect(monthKeyToDbDate("2026-12")).toBe("2026-12-01");
  });

  it("shifts months across year boundaries and builds recent months list", () => {
    expect(shiftMonthKey("2026-01", -1)).toBe("2025-12");
    expect(shiftMonthKey("2025-12", 1)).toBe("2026-01");

    const ref = new Date("2026-12-10T12:00:00Z");
    const recent = getRecentCairoMonths(3, ref, "2025-05");
    expect(recent).toEqual(["2026-12", "2026-11", "2026-10", "2025-05"]);
  });

  it("formats Cairo month labels using Western ASCII digits", () => {
    const arLabel = formatCairoMonthLabel("2026-12", "ar");
    const enLabel = formatCairoMonthLabel("2026-12", "en");
    expect(arLabel).toContain("2026");
    expect(enLabel).toContain("2026");
    expect(enLabel).toContain("December");
  });

  it("maps score thresholds to badge variants and computes summary stats", () => {
    expect(getBehaviorScoreBadgeVariant(90)).toBe("success");
    expect(getBehaviorScoreBadgeVariant(85)).toBe("success");
    expect(getBehaviorScoreBadgeVariant(70)).toBe("accent");
    expect(getBehaviorScoreBadgeVariant(55)).toBe("neutral");
    expect(getBehaviorScoreBadgeVariant(40)).toBe("warning");
    expect(getBehaviorScoreBadgeVariant(39)).toBe("danger");

    const recruiters: RecruiterBehaviorProfile[] = [
      { id: "r1", username: "sara", display_name: "سارة", avatar_url: null },
      { id: "r2", username: "omar", display_name: "عمر", avatar_url: null },
      { id: "r3", username: "mona", display_name: "منى", avatar_url: null },
    ];
    const ratingsMap = new Map<string, BehaviorRatingRecord>([
      [
        "r1",
        {
          id: "b1",
          recruiter_id: "r1",
          month: "2026-12-01",
          score: 90,
          note: "ممتاز",
          rated_by: ADMIN_UUID,
          created_at: "2026-12-04T10:00:00Z",
        },
      ],
      [
        "r2",
        {
          id: "b2",
          recruiter_id: "r2",
          month: "2026-12-01",
          score: 81,
          note: null,
          rated_by: ADMIN_UUID,
          created_at: "2026-12-04T11:00:00Z",
        },
      ],
    ]);

    expect(computeBehaviorSummary(recruiters, ratingsMap)).toEqual({
      activeRecruiters: 3,
      ratedCount: 2,
      pendingCount: 1,
      averageScore: 86,
    });
    expect(computeBehaviorSummary(recruiters, new Map())).toEqual({
      activeRecruiters: 3,
      ratedCount: 0,
      pendingCount: 3,
      averageScore: null,
    });
  });

  it("validates upsertBehaviorRatingSchema and normalizes Arabic-Indic scores", () => {
    const validArabic = upsertBehaviorRatingSchema.safeParse({
      recruiterId: VALID_UUID,
      month: "2026-12",
      score: " ٨٥ ",
      note: "  التزام رائع بالمواعيد  ",
    });
    expect(validArabic.success).toBe(true);
    if (validArabic.success) {
      expect(validArabic.data).toEqual({
        recruiterId: VALID_UUID,
        month: "2026-12-01",
        score: 85,
        note: "التزام رائع بالمواعيد",
      });
    }

    const boundaryZero = upsertBehaviorRatingSchema.safeParse({
      recruiterId: VALID_UUID,
      month: "2026-12-01",
      score: 0,
      note: "   ",
    });
    expect(boundaryZero.success).toBe(true);
    if (boundaryZero.success) {
      expect(boundaryZero.data.score).toBe(0);
      expect(boundaryZero.data.note).toBeNull();
    }

    const boundaryHundred = upsertBehaviorRatingSchema.safeParse({
      recruiterId: VALID_UUID,
      month: "2026-12-01",
      score: "١٠٠",
    });
    expect(boundaryHundred.success).toBe(true);
    if (boundaryHundred.success) {
      expect(boundaryHundred.data.score).toBe(100);
      expect(boundaryHundred.data.note).toBeNull();
    }
  });

  it("rejects invalid recruiterId, month, score, and overly long notes", () => {
    const badRecruiter = upsertBehaviorRatingSchema.safeParse({
      recruiterId: "not-uuid",
      month: "2026-12-01",
      score: 80,
    });
    expect(badRecruiter.success).toBe(false);
    if (!badRecruiter.success) {
      expect(badRecruiter.error.issues[0]?.message).toBe("recruiterIdInvalid");
    }

    const badMonth = upsertBehaviorRatingSchema.safeParse({
      recruiterId: VALID_UUID,
      month: "2026-12-15",
      score: 80,
    });
    expect(badMonth.success).toBe(false);
    if (!badMonth.success) {
      expect(badMonth.error.issues[0]?.message).toBe("monthInvalid");
    }

    for (const invalidScore of ["", "-1", "101", "١٠١", "85.5", 85.5, -5, 105, "abc"]) {
      const res = upsertBehaviorRatingSchema.safeParse({
        recruiterId: VALID_UUID,
        month: "2026-12-01",
        score: invalidScore,
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0]?.message).toBe("scoreInvalid");
      }
    }

    const longNote = upsertBehaviorRatingSchema.safeParse({
      recruiterId: VALID_UUID,
      month: "2026-12-01",
      score: 80,
      note: "أ".repeat(501),
    });
    expect(longNote.success).toBe(false);
    if (!longNote.success) {
      expect(longNote.error.issues[0]?.message).toBe("noteTooLong");
    }
  });
});
