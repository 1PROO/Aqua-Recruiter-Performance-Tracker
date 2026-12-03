import { describe, expect, it } from "vitest";
import {
  aggregateRequestCandidateCounts,
  changeHiringRequestStatusSchema,
  computeHeadcountProgress,
  createHiringRequestSchema,
  normalizeAsciiDigits,
  updateHiringRequestSchema,
} from "./request-schemas";

const VALID_JOB_ID = "11111111-1111-4111-8111-111111111111";
const VALID_REQUEST_ID = "22222222-2222-4222-8222-222222222222";

describe("admin hiring request schemas and helpers", () => {
  it("validates and normalizes createHiringRequestSchema inputs", () => {
    const res = createHiringRequestSchema.safeParse({
      jobId: VALID_JOB_ID,
      department: "  الصيانة  ",
      headcount: 10,
      priority: "urgent",
      targetDate: " 2026-12-31 ",
      notes: "   ",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toEqual({
        jobId: VALID_JOB_ID,
        department: "الصيانة",
        headcount: 10,
        priority: "urgent",
        targetDate: "2026-12-31",
        notes: null,
      });
    }
  });

  it("rejects invalid headcount, department, priority, and dates", () => {
    for (const badHeadcount of [0, -1, 501, 2.5, Number.NaN]) {
      const res = createHiringRequestSchema.safeParse({
        jobId: VALID_JOB_ID,
        department: "المبيعات",
        headcount: badHeadcount,
        priority: "normal",
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0]?.message).toBe("headcountInvalid");
      }
    }

    const shortDept = createHiringRequestSchema.safeParse({
      jobId: VALID_JOB_ID,
      department: "أ",
      headcount: 3,
      priority: "high",
    });
    expect(shortDept.success).toBe(false);
    if (!shortDept.success) {
      expect(shortDept.error.issues[0]?.message).toBe("departmentInvalid");
    }

    const badDate = createHiringRequestSchema.safeParse({
      jobId: VALID_JOB_ID,
      department: "التحصيل",
      headcount: 3,
      priority: "low",
      targetDate: "2026-02-31",
    });
    expect(badDate.success).toBe(false);
    if (!badDate.success) {
      expect(badDate.error.issues[0]?.message).toBe("targetDateInvalid");
    }
  });

  it("validates updateHiringRequestSchema and changeHiringRequestStatusSchema", () => {
    const updateRes = updateHiringRequestSchema.safeParse({
      requestId: VALID_REQUEST_ID,
      jobId: VALID_JOB_ID,
      department: "العمليات",
      headcount: 4,
      priority: "high",
      targetDate: "",
      notes: "خبرة سنتين",
    });
    expect(updateRes.success).toBe(true);

    for (const status of ["open", "closed", "cancelled"] as const) {
      expect(
        changeHiringRequestStatusSchema.safeParse({
          requestId: VALID_REQUEST_ID,
          status,
        }).success,
      ).toBe(true);
    }

    expect(
      changeHiringRequestStatusSchema.safeParse({
        requestId: VALID_REQUEST_ID,
        status: "archived",
      }).success,
    ).toBe(false);
  });

  it("computes bounded headcount progress percentages", () => {
    expect(computeHeadcountProgress(0, 10)).toEqual({
      hired: 0,
      headcount: 10,
      percent: 0,
      isComplete: false,
    });

    expect(computeHeadcountProgress(3, 10)).toEqual({
      hired: 3,
      headcount: 10,
      percent: 30,
      isComplete: false,
    });

    expect(computeHeadcountProgress(10, 10)).toEqual({
      hired: 10,
      headcount: 10,
      percent: 100,
      isComplete: true,
    });

    expect(computeHeadcountProgress(14, 10)).toEqual({
      hired: 14,
      headcount: 10,
      percent: 100,
      isComplete: true,
    });

    expect(computeHeadcountProgress(2, 0)).toEqual({
      hired: 2,
      headcount: 0,
      percent: 0,
      isComplete: false,
    });
  });

  it("aggregates hired and active pipeline candidate counts per request", () => {
    const aggregated = aggregateRequestCandidateCounts([
      { request_id: "r1", stage: "new" },
      { request_id: "r1", stage: "interview_scheduled" },
      { request_id: "r1", stage: "contract_signed" },
      { request_id: "r1", stage: "working" },
      { request_id: "r1", stage: "retained_30d" },
      { request_id: "r1", stage: "rejected" },
      { request_id: "r1", stage: "left_before_30d" },
      { request_id: "r2", stage: "training_attended" },
      { request_id: "r2", stage: "no_show" },
    ]);

    expect(aggregated).toEqual({
      r1: { hiredCount: 3, activePipelineCount: 2 },
      r2: { hiredCount: 1, activePipelineCount: 0 },
    });
  });

  it("normalizes Arabic-Indic digits to ASCII", () => {
    expect(normalizeAsciiDigits("٢٥")).toBe("25");
  });
});
