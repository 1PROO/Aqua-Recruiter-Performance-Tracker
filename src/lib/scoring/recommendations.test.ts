import { describe, expect, it } from "vitest";
import {
  buildRecommendationsByFamily,
  DEFAULT_SCORING_CONFIG,
  getTopRecruiterRecommendations,
  recommendRecruitersForFamily,
  type RecommendationFunnelRow,
  type RecommendationRecruiterInput,
} from "./index";

const FAMILY_SALES = "fam-sales";
const FAMILY_TECH = "fam-tech";

function makeRecruiter(
  overrides: Partial<RecommendationRecruiterInput> & Pick<RecommendationRecruiterInput, "id">,
): RecommendationRecruiterInput {
  return {
    displayName: `Recruiter ${overrides.id}`,
    avatarUrl: null,
    isActive: true,
    ...overrides,
  };
}

function makeFunnelRow(
  overrides: Partial<RecommendationFunnelRow> = {},
): RecommendationFunnelRow {
  return {
    recruiter_id: "r1",
    family_id: FAMILY_SALES,
    volume_type: "bulk",
    period_date: "2026-12-01",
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
    ...overrides,
  };
}

describe("recommendRecruitersForFamily & buildRecommendationsByFamily (E-08)", () => {
  it("returns empty array when no active recruiters exist", () => {
    const result = recommendRecruitersForFamily({
      familyId: FAMILY_SALES,
      recruiters: [makeRecruiter({ id: "r-inactive", isActive: false })],
      funnelRows: [],
      workloadByRecruiter: {},
      config: DEFAULT_SCORING_CONFIG,
    });

    expect(result).toEqual([]);
  });

  it("ranks proven strong family specialists above 1-candidate flukes (respecting minSample)", () => {
    const recruiters = [
      makeRecruiter({ id: "r-fluke", displayName: "سالم" }),
      makeRecruiter({ id: "r-specialist", displayName: "سارة" }),
    ];

    const funnelRows: RecommendationFunnelRow[] = [
      // Specialist: n=10 >= 5, strong conversion across funnel
      makeFunnelRow({
        recruiter_id: "r-specialist",
        family_id: FAMILY_SALES,
        registered_count: 10,
        calls_count: 100,
        answered_calls_count: 80,
        interviews_scheduled_count: 10,
        interviews_attended_count: 9,
        accepted_count: 8,
        contracts_signed_count: 7,
        work_started_count: 7,
        retained_30d_count: 6,
        retention_matured_count: 7,
      }),
      // Fluke: n=1 < 5 with 100% conversion on a single candidate
      makeFunnelRow({
        recruiter_id: "r-fluke",
        family_id: FAMILY_SALES,
        registered_count: 1,
        calls_count: 5,
        answered_calls_count: 5,
        interviews_scheduled_count: 1,
        interviews_attended_count: 1,
        accepted_count: 1,
        contracts_signed_count: 1,
        work_started_count: 1,
        retained_30d_count: 1,
        retention_matured_count: 1,
      }),
    ];

    const recommendations = recommendRecruitersForFamily({
      familyId: FAMILY_SALES,
      recruiters,
      funnelRows,
      workloadByRecruiter: {
        "r-specialist": 4,
        "r-fluke": 0,
      },
      behaviorByRecruiter: {
        "r-specialist": 90,
      },
      config: DEFAULT_SCORING_CONFIG,
    });

    expect(recommendations).toHaveLength(2);
    expect(recommendations[0]?.recruiterId).toBe("r-specialist");
    expect(recommendations[0]?.rank).toBe(1);
    expect(recommendations[0]?.hasSufficientSample).toBe(true);
    expect(recommendations[0]?.familySampleCount).toBe(10);
    expect(recommendations[0]?.reasonCode).toBe("strong_specialist");
    expect(recommendations[0]?.activeWorkloadCount).toBe(4);

    expect(recommendations[1]?.recruiterId).toBe("r-fluke");
    expect(recommendations[1]?.rank).toBe(2);
    expect(recommendations[1]?.hasSufficientSample).toBe(false);
    expect(recommendations[1]?.isProvisional).toBe(true);
    expect(recommendations[1]?.familySampleCount).toBe(1);
    expect(recommendations[1]?.recommendationScore).toBeLessThan(
      recommendations[0]?.recommendationScore ?? 0,
    );
  });

  it("factors active pipeline workload so lower-workload specialists outrank overloaded peers", () => {
    const recruiters = [
      makeRecruiter({ id: "r-busy", displayName: "كريم" }),
      makeRecruiter({ id: "r-available", displayName: "ندى" }),
    ];

    const sharedCounts = {
      family_id: FAMILY_TECH,
      volume_type: "single",
      registered_count: 8,
      calls_count: 40,
      answered_calls_count: 32,
      interviews_scheduled_count: 8,
      interviews_attended_count: 7,
      sent_to_manager_count: 7,
      accepted_count: 6,
      contracts_signed_count: 5,
      work_started_count: 5,
      retained_30d_count: 4,
      retention_matured_count: 5,
      speed_days_sum: 35,
      speed_sample_count: 5,
    } as const;

    const recommendations = recommendRecruitersForFamily({
      familyId: FAMILY_TECH,
      recruiters,
      funnelRows: [
        makeFunnelRow({ recruiter_id: "r-busy", ...sharedCounts }),
        makeFunnelRow({ recruiter_id: "r-available", ...sharedCounts }),
      ],
      workloadByRecruiter: new Map([
        ["r-busy", 18],
        ["r-available", 2],
      ]),
      config: DEFAULT_SCORING_CONFIG,
    });

    expect(recommendations[0]?.recruiterId).toBe("r-available");
    expect(recommendations[0]?.reasonCode).toBe("strong_specialist");
    expect(recommendations[0]?.activeWorkloadCount).toBe(2);

    expect(recommendations[1]?.recruiterId).toBe("r-busy");
    expect(recommendations[1]?.reasonCode).toBe("balanced_fit");
    expect(recommendations[1]?.activeWorkloadCount).toBe(18);
    expect(recommendations[0]?.recommendationScore).toBeGreaterThan(
      recommendations[1]?.recommendationScore ?? 0,
    );
  });

  it("falls back cleanly to overall score and low workload during family cold-start", () => {
    const recruiters = [
      makeRecruiter({ id: "r-new-busy", displayName: "أحمد" }),
      makeRecruiter({ id: "r-new-free", displayName: "منى" }),
      makeRecruiter({ id: "r-strong-other", displayName: "ياسمين" }),
    ];

    const funnelRows: RecommendationFunnelRow[] = [
      // Strong performer in TECH, zero rows in SALES
      makeFunnelRow({
        recruiter_id: "r-strong-other",
        family_id: FAMILY_TECH,
        registered_count: 15,
        calls_count: 90,
        answered_calls_count: 75,
        interviews_scheduled_count: 12,
        interviews_attended_count: 10,
        accepted_count: 8,
        contracts_signed_count: 7,
        work_started_count: 7,
        retained_30d_count: 6,
        retention_matured_count: 7,
      }),
    ];

    const recommendations = recommendRecruitersForFamily({
      familyId: FAMILY_SALES,
      recruiters,
      funnelRows,
      workloadByRecruiter: {
        "r-strong-other": 3,
        "r-new-free": 1,
        "r-new-busy": 12,
      },
      config: DEFAULT_SCORING_CONFIG,
    });

    expect(recommendations.map((item) => item.recruiterId)).toEqual([
      "r-strong-other",
      "r-new-free",
      "r-new-busy",
    ]);

    expect(recommendations[0]?.familyScore).toBeNull();
    expect(recommendations[0]?.familySampleCount).toBe(0);
    expect(recommendations[0]?.hasSufficientSample).toBe(false);
    expect(recommendations[0]?.overallScore).not.toBeNull();
    expect(recommendations[0]?.overallSampleCount).toBe(15);
    expect(recommendations[0]?.reasonCode).toBe("balanced_fit");

    expect(recommendations[1]?.overallScore).toBeNull();
    expect(recommendations[1]?.reasonCode).toBe("low_workload_fallback");
    expect(recommendations[2]?.reasonCode).toBe("low_workload_fallback");
  });

  it("breaks exact ties deterministically and sanitizes invalid workload values", () => {
    const recruiters = [
      makeRecruiter({ id: "r-2", displayName: "باسم" }),
      makeRecruiter({ id: "r-1", displayName: "أمل" }),
    ];

    const recommendations = recommendRecruitersForFamily({
      familyId: FAMILY_SALES,
      recruiters,
      funnelRows: [],
      workloadByRecruiter: {
        "r-1": -5,
        "r-2": Number.NaN,
      },
      config: DEFAULT_SCORING_CONFIG,
    });

    expect(recommendations[0]?.recruiterId).toBe("r-1");
    expect(recommendations[0]?.activeWorkloadCount).toBe(0);
    expect(recommendations[1]?.recruiterId).toBe("r-2");
    expect(recommendations[1]?.activeWorkloadCount).toBe(0);
    expect(recommendations[0]?.rank).toBe(1);
    expect(recommendations[1]?.rank).toBe(2);
  });

  it("supports getTopRecruiterRecommendations and buildRecommendationsByFamily", () => {
    const recruiters = [
      makeRecruiter({ id: "r1", displayName: "سارة" }),
      makeRecruiter({ id: "r2", displayName: "كريم" }),
      makeRecruiter({ id: "r3", displayName: "ندى" }),
      makeRecruiter({ id: "r4", displayName: "يوسف" }),
    ];

    const byFamily = buildRecommendationsByFamily({
      familyIds: [FAMILY_SALES, FAMILY_TECH, FAMILY_SALES, ""],
      recruiters,
      funnelRows: [
        makeFunnelRow({
          recruiter_id: "r1",
          family_id: FAMILY_SALES,
          registered_count: 10,
          calls_count: 100,
          answered_calls_count: 85,
          interviews_scheduled_count: 10,
          interviews_attended_count: 9,
          accepted_count: 8,
          contracts_signed_count: 7,
          retained_30d_count: 6,
          retention_matured_count: 7,
        }),
        makeFunnelRow({
          recruiter_id: "r3",
          family_id: FAMILY_TECH,
          registered_count: 8,
          calls_count: 80,
          answered_calls_count: 70,
          interviews_scheduled_count: 8,
          interviews_attended_count: 7,
          accepted_count: 6,
          contracts_signed_count: 5,
          retained_30d_count: 5,
          retention_matured_count: 5,
        }),
      ],
      workloadByRecruiter: { r1: 2, r2: 4, r3: 1, r4: 8 },
      config: DEFAULT_SCORING_CONFIG,
    });

    expect(Object.keys(byFamily)).toEqual([FAMILY_SALES, FAMILY_TECH]);
    expect(byFamily[FAMILY_SALES]?.[0]?.recruiterId).toBe("r1");
    expect(byFamily[FAMILY_TECH]?.[0]?.recruiterId).toBe("r3");

    const top3 = getTopRecruiterRecommendations(byFamily[FAMILY_SALES] ?? []);
    expect(top3).toHaveLength(3);
    expect(getTopRecruiterRecommendations(byFamily[FAMILY_SALES] ?? [], 0)).toEqual([]);
  });
});
