import { describe, expect, it } from "vitest";
import { DEFAULT_SCORING_CONFIG } from "@/lib/scoring";
import {
  ADMIN_ANALYTICS_TABS,
  buildAdminAnalyticsData,
  buildAdminAnalyticsHref,
  buildRecruiterFamilyHeatmap,
  buildSourceAnalysis,
  computeStageDurations,
  matchHeatmapScaleStep,
  parseAdminAnalyticsFilters,
  type AdminAnalyticsEventInput,
  type AdminEmploymentRowInput,
  type AdminProfileRowInput,
  type AdminSafeCandidateInput,
  type AdminSourceRowInput,
} from "./analytics-helpers";
import type { JobFamilyRowInput, RecruiterFunnelRowInput } from "./profile-helpers";

const RECRUITER_A = "11111111-1111-4111-8111-111111111111";
const RECRUITER_B = "22222222-2222-4222-8222-222222222222";
const ADMIN_ID = "33333333-3333-4333-8333-333333333333";

const FAMILY_SALES = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const FAMILY_TECH = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

const PROFILES: AdminProfileRowInput[] = [
  { id: RECRUITER_A, display_name: "سارة محمود", role: "recruiter", is_active: true },
  { id: RECRUITER_B, display_name: "كريم عادل", role: "recruiter", is_active: true },
  { id: ADMIN_ID, display_name: "المدير", role: "admin", is_active: true },
];

const FAMILIES: JobFamilyRowInput[] = [
  { id: FAMILY_SALES, name_ar: "المبيعات", name_en: "Sales", sort_order: 1 },
  { id: FAMILY_TECH, name_ar: "الفنيين", name_en: "Technicians", sort_order: 2 },
];

function makeFunnelRow(
  overrides: Partial<RecruiterFunnelRowInput> = {},
): RecruiterFunnelRowInput {
  return {
    recruiter_id: RECRUITER_A,
    family_id: FAMILY_SALES,
    decision_track: "recruiter",
    volume_type: "bulk",
    period_date: "2026-12-10",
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

describe("analytics-helpers (E-05)", () => {
  describe("parseAdminAnalyticsFilters", () => {
    it("defaults to this_month in Africa/Cairo across UTC midnight boundaries", () => {
      // 2026-11-30T22:30:00Z is 2026-12-01 00:30:00 in Africa/Cairo
      const filters = parseAdminAnalyticsFilters(
        {},
        { now: new Date("2026-11-30T22:30:00.000Z") },
      );

      expect(filters).toEqual({
        preset: "this_month",
        fromDateStr: "2026-12-01",
        toDateStr: "2026-12-01",
        recruiterId: "all",
        familyId: "all",
        tab: "funnel",
      });
    });

    it("parses valid custom range and validates recruiter/family UUIDs", () => {
      const filters = parseAdminAnalyticsFilters(
        {
          preset: "custom",
          from: "2026-12-01",
          to: "2026-12-15",
          recruiter: RECRUITER_A,
          family: "not-a-uuid",
          tab: "timeInStage",
        },
        {
          validRecruiterIds: new Set([RECRUITER_A, RECRUITER_B]),
          validFamilyIds: new Set([FAMILY_SALES, FAMILY_TECH]),
        },
      );

      expect(filters).toEqual({
        preset: "custom",
        fromDateStr: "2026-12-01",
        toDateStr: "2026-12-15",
        recruiterId: RECRUITER_A,
        familyId: "all",
        tab: "timeInStage",
      });
    });

    it("falls back to this_month when custom from > to", () => {
      const filters = parseAdminAnalyticsFilters(
        {
          preset: "custom",
          from: "2026-12-20",
          to: "2026-12-05",
        },
        { now: new Date("2026-12-15T12:00:00.000Z") },
      );

      expect(filters.preset).toBe("this_month");
      expect(filters.fromDateStr).toBe("2026-12-01");
      expect(filters.toDateStr).toBe("2026-12-15");
    });

    it("builds clean analytics hrefs", () => {
      expect(
        buildAdminAnalyticsHref({
          preset: "custom",
          fromDateStr: "2026-12-01",
          toDateStr: "2026-12-10",
          recruiterId: RECRUITER_A,
          familyId: FAMILY_TECH,
          tab: "timeInStage",
        }),
      ).toBe(
        `/admin/analytics?preset=custom&from=2026-12-01&to=2026-12-10&recruiter=${RECRUITER_A}&family=${FAMILY_TECH}&tab=timeInStage`,
      );
    });
  });

  describe("computeStageDurations", () => {
    const candidatesById = new Map<
      string,
      Pick<AdminSafeCandidateInput, "owner_id" | "family_id">
    >([
      ["cand-1", { owner_id: RECRUITER_A, family_id: FAMILY_SALES }],
      ["cand-2", { owner_id: RECRUITER_A, family_id: FAMILY_SALES }],
      ["cand-3", { owner_id: RECRUITER_B, family_id: FAMILY_TECH }],
    ]);

    const events: AdminAnalyticsEventInput[] = [
      // Candidate 1 (unsorted order intentionally):
      // new -> contacted: 1 day, contacted -> interview_scheduled: 5 days, interview_scheduled -> interview_attended: 2 days
      {
        candidate_id: "cand-1",
        event_type: "stage_changed",
        from_stage: "contacted",
        to_stage: "interview_scheduled",
        occurred_at: "2026-12-07T10:00:00.000Z",
      },
      {
        candidate_id: "cand-1",
        event_type: "registered",
        from_stage: null,
        to_stage: "new",
        occurred_at: "2026-12-01T10:00:00.000Z",
      },
      {
        candidate_id: "cand-1",
        event_type: "stage_changed",
        from_stage: "new",
        to_stage: "contacted",
        occurred_at: "2026-12-02T10:00:00.000Z",
      },
      {
        candidate_id: "cand-1",
        event_type: "stage_changed",
        from_stage: "interview_scheduled",
        to_stage: "interview_attended",
        occurred_at: "2026-12-09T10:00:00.000Z",
      },
      // Candidate 2:
      // new -> contacted: 2 days, contacted -> interview_scheduled: 7 days
      {
        candidate_id: "cand-2",
        event_type: "registered",
        from_stage: null,
        to_stage: "new",
        occurred_at: "2026-12-03T10:00:00.000Z",
      },
      {
        candidate_id: "cand-2",
        event_type: "stage_changed",
        from_stage: "new",
        to_stage: "contacted",
        occurred_at: "2026-12-05T10:00:00.000Z",
      },
      {
        candidate_id: "cand-2",
        event_type: "stage_changed",
        from_stage: "contacted",
        to_stage: "interview_scheduled",
        occurred_at: "2026-12-12T10:00:00.000Z",
      },
      // Candidate 3 (Recruiter B / Tech):
      // new -> contacted: 4 days (transition in Nov, outside Dec range when filtered)
      {
        candidate_id: "cand-3",
        event_type: "registered",
        from_stage: null,
        to_stage: "new",
        occurred_at: "2026-11-20T10:00:00.000Z",
      },
      {
        candidate_id: "cand-3",
        event_type: "stage_changed",
        from_stage: "new",
        to_stage: "contacted",
        occurred_at: "2026-11-24T10:00:00.000Z",
      },
    ];

    it("computes average and median days per stage and detects the slowest bottleneck", () => {
      const result = computeStageDurations(events, {
        fromDateStr: "2026-12-01",
        toDateStr: "2026-12-31",
        candidatesById,
      });

      expect(result.bottleneckStage).toBe("contacted");
      expect(result.maxAvgDays).toBe(6);
      expect(result.totalTransitions).toBe(5);
      expect(result.stages).toEqual([
        {
          stage: "new",
          sampleCount: 2,
          avgDays: 1.5,
          medianDays: 1.5,
          minDays: 1,
          maxDays: 2,
          isBottleneck: false,
        },
        {
          stage: "contacted",
          sampleCount: 2,
          avgDays: 6,
          medianDays: 6,
          minDays: 5,
          maxDays: 7,
          isBottleneck: true,
        },
        {
          stage: "interview_scheduled",
          sampleCount: 1,
          avgDays: 2,
          medianDays: 2,
          minDays: 2,
          maxDays: 2,
          isBottleneck: false,
        },
      ]);
    });

    it("filters durations by recruiterId and familyId and includes all_time events", () => {
      const result = computeStageDurations(events, {
        recruiterId: RECRUITER_B,
        familyId: FAMILY_TECH,
        candidatesById,
      });

      expect(result.totalTransitions).toBe(1);
      expect(result.bottleneckStage).toBe("new");
      expect(result.stages[0]).toEqual({
        stage: "new",
        sampleCount: 1,
        avgDays: 4,
        medianDays: 4,
        minDays: 4,
        maxDays: 4,
        isBottleneck: true,
      });
    });

    it("returns empty summary when there are no valid transitions", () => {
      const result = computeStageDurations([], { candidatesById });
      expect(result).toEqual({
        stages: [],
        bottleneckStage: null,
        maxAvgDays: 0,
        totalTransitions: 0,
      });
    });
  });

  describe("buildAdminAnalyticsData", () => {
    it("computes KPIs with exact denominators, recruiter scores, min-sample job family flags, and time-in-stage", () => {
      const funnelRows: RecruiterFunnelRowInput[] = [
        // Recruiter A / Sales: sufficient sample (n=12 >= 5)
        makeFunnelRow({
          recruiter_id: RECRUITER_A,
          family_id: FAMILY_SALES,
          period_date: "2026-12-05",
          registered_count: 12,
          calls_count: 40,
          answered_calls_count: 32,
          interviews_scheduled_count: 10,
          interviews_attended_count: 8,
          accepted_count: 6,
          contracts_signed_count: 5,
          work_started_count: 4,
          retained_30d_count: 3,
          retention_matured_count: 4,
        }),
        // Recruiter B / Tech: insufficient sample (n=3 < 5)
        makeFunnelRow({
          recruiter_id: RECRUITER_B,
          family_id: FAMILY_TECH,
          period_date: "2026-12-08",
          registered_count: 3,
          calls_count: 10,
          answered_calls_count: 8,
          interviews_scheduled_count: 2,
          interviews_attended_count: 1,
          accepted_count: 0,
          contracts_signed_count: 0,
        }),
        // Outside selected period (November) - should be excluded
        makeFunnelRow({
          recruiter_id: RECRUITER_A,
          family_id: FAMILY_SALES,
          period_date: "2026-11-18",
          registered_count: 50,
          calls_count: 100,
        }),
      ];

      const filters = parseAdminAnalyticsFilters(
        { preset: "this_month" },
        { now: new Date("2026-12-15T12:00:00.000Z") },
      );

      const data = buildAdminAnalyticsData({
        funnelRows,
        profiles: PROFILES,
        jobFamilies: FAMILIES,
        behaviorRatings: [{ recruiter_id: RECRUITER_A, month: "2026-12-01", score: 90 }],
        config: DEFAULT_SCORING_CONFIG,
        filters,
        events: [
          {
            candidate_id: "cand-1",
            event_type: "registered",
            from_stage: null,
            to_stage: "new",
            occurred_at: "2026-12-01T10:00:00.000Z",
          },
          {
            candidate_id: "cand-1",
            event_type: "stage_changed",
            from_stage: "new",
            to_stage: "contacted",
            occurred_at: "2026-12-04T10:00:00.000Z",
          },
        ],
        candidates: [
          {
            id: "cand-1",
            owner_id: RECRUITER_A,
            job_id: "job-1",
            request_id: "req-1",
            family_id: FAMILY_SALES,
          },
        ],
      });

      expect(data.hasFunnelData).toBe(true);
      expect(data.kpis).toEqual({
        registeredCount: 15,
        callsCount: 50,
        reachRate: { ratePct: 80, numerator: 40, denominator: 50 },
        showRate: { ratePct: 75, numerator: 9, denominator: 12 },
        contractRate: { ratePct: 83, numerator: 5, denominator: 6 },
        retentionRate: { ratePct: 75, numerator: 3, denominator: 4 },
        retentionPending: false,
      });

      expect(data.funnel).toEqual({
        registered: 15,
        interview_scheduled: 12,
        interview_attended: 9,
        accepted: 6,
        contract_signed: 5,
        working: 4,
        retained_30d: 3,
      });

      expect(data.recruiterBreakdown).toHaveLength(2);
      expect(data.recruiterBreakdown[0]?.recruiterId).toBe(RECRUITER_A);
      expect(data.recruiterBreakdown[0]?.hasSufficientSample).toBe(true);
      expect(data.recruiterBreakdown[1]?.recruiterId).toBe(RECRUITER_B);
      expect(data.recruiterBreakdown[1]?.hasSufficientSample).toBe(false);
      expect(data.recruiterBreakdown[1]?.isProvisional).toBe(true);

      expect(data.familyBreakdown).toHaveLength(2);
      expect(data.familyBreakdown[0]?.familyId).toBe(FAMILY_SALES);
      expect(data.familyBreakdown[0]?.hasSufficientSample).toBe(true);
      expect(data.familyBreakdown[1]?.familyId).toBe(FAMILY_TECH);
      expect(data.familyBreakdown[1]?.hasSufficientSample).toBe(false);
      expect(data.familyBreakdown[1]?.sampleCount).toBe(3);

      expect(data.timeInStage.bottleneckStage).toBe("new");
      expect(data.timeInStage.stages[0]?.avgDays).toBe(3);
    });
  });

  describe("buildSourceAnalysis (E-06)", () => {
    const SRC_LINKEDIN = "cccccccc-cccc-4ccc-8ccc-ccccccccccc1";
    const SRC_FACEBOOK = "cccccccc-cccc-4ccc-8ccc-ccccccccccc2";
    const SRC_TIKTOK = "cccccccc-cccc-4ccc-8ccc-ccccccccccc3";

    const SOURCES: AdminSourceRowInput[] = [
      { id: SRC_LINKEDIN, name_ar: "لينكدإن", name_en: "LinkedIn", is_active: true },
      { id: SRC_FACEBOOK, name_ar: "فيسبوك", name_en: "Facebook", is_active: true },
      { id: SRC_TIKTOK, name_ar: "تيك توك", name_en: "TikTok", is_active: false },
    ];

    const CANDIDATES: AdminSafeCandidateInput[] = [
      // LinkedIn: 2 candidates in Dec (Recruiter A, Sales)
      {
        id: "c-li-1",
        owner_id: RECRUITER_A,
        job_id: "job-1",
        request_id: "req-1",
        family_id: FAMILY_SALES,
        source_id: SRC_LINKEDIN,
        created_at: "2026-12-02T10:00:00.000Z",
        stage: "retained_30d",
      },
      {
        id: "c-li-2",
        owner_id: RECRUITER_A,
        job_id: "job-1",
        request_id: "req-1",
        family_id: FAMILY_SALES,
        source_id: SRC_LINKEDIN,
        created_at: "2026-12-04T10:00:00.000Z",
        stage: "left_before_30d",
      },
      // Facebook: 3 candidates in Dec (2 Recruiter A Sales, 1 Recruiter B Tech)
      {
        id: "c-fb-1",
        owner_id: RECRUITER_A,
        job_id: "job-1",
        request_id: "req-1",
        family_id: FAMILY_SALES,
        source_id: SRC_FACEBOOK,
        created_at: "2026-12-03T10:00:00.000Z",
        stage: "working",
      },
      {
        id: "c-fb-2",
        owner_id: RECRUITER_A,
        job_id: "job-1",
        request_id: "req-1",
        family_id: FAMILY_SALES,
        source_id: SRC_FACEBOOK,
        created_at: "2026-12-05T10:00:00.000Z",
        stage: "interview_attended",
      },
      {
        id: "c-fb-3",
        owner_id: RECRUITER_B,
        job_id: "job-2",
        request_id: "req-2",
        family_id: FAMILY_TECH,
        source_id: SRC_FACEBOOK,
        created_at: "2026-12-06T10:00:00.000Z",
        stage: "no_show",
      },
      // Outside Dec (November) - excluded when filtering this_month
      {
        id: "c-tt-old",
        owner_id: RECRUITER_A,
        job_id: "job-1",
        request_id: "req-1",
        family_id: FAMILY_SALES,
        source_id: SRC_TIKTOK,
        created_at: "2026-11-10T10:00:00.000Z",
        stage: "new",
      },
    ];

    const EVENTS: AdminAnalyticsEventInput[] = [
      {
        candidate_id: "c-li-1",
        event_type: "registered",
        from_stage: null,
        to_stage: "new",
        occurred_at: "2026-12-02T10:00:00.000Z",
      },
      {
        candidate_id: "c-li-1",
        event_type: "stage_changed",
        from_stage: "interested",
        to_stage: "interview_scheduled",
        occurred_at: "2026-12-03T10:00:00.000Z",
      },
      {
        candidate_id: "c-li-1",
        event_type: "stage_changed",
        from_stage: "interview_scheduled",
        to_stage: "interview_attended",
        occurred_at: "2026-12-04T10:00:00.000Z",
      },
      {
        candidate_id: "c-li-2",
        event_type: "registered",
        from_stage: null,
        to_stage: "new",
        occurred_at: "2026-12-04T10:00:00.000Z",
      },
      {
        candidate_id: "c-li-2",
        event_type: "stage_changed",
        from_stage: "interested",
        to_stage: "interview_scheduled",
        occurred_at: "2026-12-05T10:00:00.000Z",
      },
      {
        candidate_id: "c-li-2",
        event_type: "stage_changed",
        from_stage: "interview_scheduled",
        to_stage: "interview_attended",
        occurred_at: "2026-12-06T10:00:00.000Z",
      },
      // Facebook events: 3 scheduled, 2 attended
      {
        candidate_id: "c-fb-1",
        event_type: "stage_changed",
        from_stage: "interested",
        to_stage: "interview_scheduled",
        occurred_at: "2026-12-04T10:00:00.000Z",
      },
      {
        candidate_id: "c-fb-1",
        event_type: "stage_changed",
        from_stage: "interview_scheduled",
        to_stage: "interview_attended",
        occurred_at: "2026-12-05T10:00:00.000Z",
      },
      {
        candidate_id: "c-fb-2",
        event_type: "stage_changed",
        from_stage: "interested",
        to_stage: "interview_scheduled",
        occurred_at: "2026-12-06T10:00:00.000Z",
      },
      {
        candidate_id: "c-fb-2",
        event_type: "stage_changed",
        from_stage: "interview_scheduled",
        to_stage: "interview_attended",
        occurred_at: "2026-12-07T10:00:00.000Z",
      },
      {
        candidate_id: "c-fb-3",
        event_type: "stage_changed",
        from_stage: "interested",
        to_stage: "interview_scheduled",
        occurred_at: "2026-12-07T12:00:00.000Z",
      },
    ];

    const EMPLOYMENTS: AdminEmploymentRowInput[] = [
      {
        candidate_id: "c-li-1",
        retention_status: "retained",
        work_started_at: "2026-12-05T08:00:00.000Z",
        retention_due_at: "2026-12-20T08:00:00.000Z",
      },
      {
        candidate_id: "c-li-2",
        retention_status: "left",
        work_started_at: "2026-12-06T08:00:00.000Z",
        retention_due_at: "2026-12-21T08:00:00.000Z",
      },
      {
        candidate_id: "c-fb-1",
        retention_status: "pending",
        work_started_at: "2026-12-10T08:00:00.000Z",
        retention_due_at: "2027-01-09T08:00:00.000Z",
      },
    ];

    it("computes volume, share %, show rate, and 30-day retention per source sorted by volume", () => {
      const filters = parseAdminAnalyticsFilters(
        { preset: "this_month", tab: "sources" },
        { now: new Date("2026-12-22T12:00:00.000Z") },
      );
      expect(filters.tab).toBe("sources");

      const result = buildSourceAnalysis({
        sources: SOURCES,
        candidates: CANDIDATES,
        events: EVENTS,
        employments: EMPLOYMENTS,
        filters,
        minSample: 5,
        now: new Date("2026-12-22T12:00:00.000Z"),
      });

      expect(result.totalRegistered).toBe(5);
      expect(result.sources).toHaveLength(2);
      expect(result.topVolumeSource?.sourceId).toBe(SRC_FACEBOOK);
      expect(result.bestRetentionSource?.sourceId).toBe(SRC_LINKEDIN);

      const fb = result.sources[0];
      expect(fb).toMatchObject({
        sourceId: SRC_FACEBOOK,
        registeredCount: 3,
        sharePct: 60,
        scheduledCount: 3,
        attendedCount: 2,
        showRate: { ratePct: 67, numerator: 2, denominator: 3 },
        workStartedCount: 1,
        maturedCount: 0,
        retainedCount: 0,
        retentionPending: true,
      });

      const li = result.sources[1];
      expect(li).toMatchObject({
        sourceId: SRC_LINKEDIN,
        registeredCount: 2,
        sharePct: 40,
        scheduledCount: 2,
        attendedCount: 2,
        showRate: { ratePct: 100, numerator: 2, denominator: 2 },
        workStartedCount: 2,
        maturedCount: 2,
        retainedCount: 1,
        retentionRate: { ratePct: 50, numerator: 1, denominator: 2 },
        retentionPending: false,
      });
    });

    it("filters source metrics by recruiterId and familyId and returns empty when none match", () => {
      const techFilters = parseAdminAnalyticsFilters(
        { preset: "this_month", recruiter: RECRUITER_B, family: FAMILY_TECH },
        {
          validRecruiterIds: new Set([RECRUITER_A, RECRUITER_B]),
          validFamilyIds: new Set([FAMILY_SALES, FAMILY_TECH]),
          now: new Date("2026-12-22T12:00:00.000Z"),
        },
      );

      const techResult = buildSourceAnalysis({
        sources: SOURCES,
        candidates: CANDIDATES,
        events: EVENTS,
        employments: EMPLOYMENTS,
        filters: techFilters,
      });

      expect(techResult.totalRegistered).toBe(1);
      expect(techResult.sources).toHaveLength(1);
      expect(techResult.sources[0]?.sourceId).toBe(SRC_FACEBOOK);
      expect(techResult.sources[0]?.showRate).toEqual({ ratePct: 0, numerator: 0, denominator: 1 });

      const emptyResult = buildSourceAnalysis({
        sources: SOURCES,
        candidates: [],
        events: [],
        employments: [],
        filters: techFilters,
      });
      expect(emptyResult.sources).toEqual([]);
      expect(emptyResult.topVolumeSource).toBeNull();
      expect(emptyResult.bestRetentionSource).toBeNull();
    });
  });

  describe("buildRecruiterFamilyHeatmap (E-07)", () => {
    const INACTIVE_RECRUITER = "44444444-4444-4444-8444-444444444444";

    it("exposes all 4 analytics tabs and maps all 5 HEATMAP_SCALE bands", () => {
      expect(ADMIN_ANALYTICS_TABS).toEqual(["funnel", "timeInStage", "sources", "heatmap"]);
      expect(matchHeatmapScaleStep(20)?.id).toBe("danger");
      expect(matchHeatmapScaleStep(45)?.id).toBe("warning");
      expect(matchHeatmapScaleStep(60)?.id).toBe("neutral");
      expect(matchHeatmapScaleStep(78)?.id).toBe("mint");
      expect(matchHeatmapScaleStep(92)?.id).toBe("success");
    });

    it("computes per-cell score, sample size, scaleStep for >= minSample, and marks < minSample as insufficient", () => {
      const profilesWithInactive: AdminProfileRowInput[] = [
        ...PROFILES,
        {
          id: INACTIVE_RECRUITER,
          display_name: "غير نشط",
          role: "recruiter",
          is_active: false,
        },
      ];

      const reversedFamilies: JobFamilyRowInput[] = [
        { id: FAMILY_TECH, name_ar: "الفنيين", name_en: "Technicians", sort_order: 2 },
        { id: FAMILY_SALES, name_ar: "المبيعات", name_en: "Sales", sort_order: 1 },
      ];

      const funnelRows: RecruiterFunnelRowInput[] = [
        // Recruiter A / Sales: n=10 >= 5, strong performance
        makeFunnelRow({
          recruiter_id: RECRUITER_A,
          family_id: FAMILY_SALES,
          period_date: "2026-12-05",
          registered_count: 10,
          calls_count: 30,
          answered_calls_count: 25,
          interviews_scheduled_count: 10,
          interviews_attended_count: 9,
          accepted_count: 8,
          contracts_signed_count: 7,
          work_started_count: 6,
          retained_30d_count: 5,
          retention_matured_count: 6,
        }),
        // Recruiter B / Tech: n=2 < 5 -> insufficient
        makeFunnelRow({
          recruiter_id: RECRUITER_B,
          family_id: FAMILY_TECH,
          period_date: "2026-12-08",
          registered_count: 2,
          calls_count: 8,
          answered_calls_count: 6,
          interviews_scheduled_count: 2,
          interviews_attended_count: 2,
          accepted_count: 2,
          contracts_signed_count: 2,
        }),
        // November row - outside Dec range
        makeFunnelRow({
          recruiter_id: RECRUITER_B,
          family_id: FAMILY_SALES,
          period_date: "2026-11-15",
          registered_count: 20,
        }),
      ];

      const filters = parseAdminAnalyticsFilters(
        { preset: "this_month", tab: "heatmap" },
        { now: new Date("2026-12-15T12:00:00.000Z") },
      );
      expect(filters.tab).toBe("heatmap");
      expect(buildAdminAnalyticsHref(filters)).toBe("/admin/analytics?preset=this_month&tab=heatmap");

      const heatmap = buildRecruiterFamilyHeatmap({
        funnelRows,
        profiles: profilesWithInactive,
        jobFamilies: reversedFamilies,
        behaviorRatings: [{ recruiter_id: RECRUITER_A, month: "2026-12-01", score: 90 }],
        config: DEFAULT_SCORING_CONFIG,
        filters,
      });

      // Only active recruiters (A and B) sorted by Arabic displayName; admin & inactive excluded
      expect(heatmap.rows.map((r) => r.recruiterId)).toEqual([RECRUITER_A, RECRUITER_B]);
      // Families sorted by sort_order (Sales=1, Tech=2)
      expect(heatmap.columns.map((c) => c.familyId)).toEqual([FAMILY_SALES, FAMILY_TECH]);
      expect(heatmap.hasAnyActivity).toBe(true);

      const recruiterARow = heatmap.rows[0];
      const recruiterASalesCell = recruiterARow?.cells[0];
      expect(recruiterASalesCell).toBeDefined();
      expect(recruiterASalesCell?.hasSufficientSample).toBe(true);
      expect(recruiterASalesCell?.insufficientData).toBe(false);
      expect(recruiterASalesCell?.sampleCount).toBe(10);
      expect(recruiterASalesCell?.score).toBeTypeOf("number");
      expect(recruiterASalesCell?.scaleStep).not.toBeNull();

      // Recruiter A / Tech has n=0 -> insufficient
      const recruiterATechCell = recruiterARow?.cells[1];
      expect(recruiterATechCell).toMatchObject({
        recruiterId: RECRUITER_A,
        familyId: FAMILY_TECH,
        sampleCount: 0,
        hasSufficientSample: false,
        insufficientData: true,
        scaleStep: null,
      });

      // Recruiter B / Tech has n=2 < 5 -> insufficient and no scaleStep
      const recruiterBTechCell = heatmap.rows[1]?.cells[1];
      expect(recruiterBTechCell).toMatchObject({
        recruiterId: RECRUITER_B,
        familyId: FAMILY_TECH,
        sampleCount: 2,
        hasSufficientSample: false,
        insufficientData: true,
        scaleStep: null,
      });
    });

    it("excludes developer, admin, and viewer roles from recruiter options, breakdown, and heatmap", () => {
      const devId = "44444444-4444-4444-8444-444444444444";
      const viewerId = "55555555-5555-4555-8555-555555555555";
      const mixedProfiles: AdminProfileRowInput[] = [
        ...PROFILES,
        { id: devId, display_name: "مطور النظام", role: "developer", is_active: true },
        { id: viewerId, display_name: "المالك", role: "viewer", is_active: true },
      ];

      const filters = parseAdminAnalyticsFilters(
        { preset: "this_month" },
        { now: new Date("2026-12-15T12:00:00.000Z") },
      );

      const data = buildAdminAnalyticsData({
        funnelRows: [
          makeFunnelRow({
            recruiter_id: RECRUITER_A,
            family_id: FAMILY_SALES,
            period_date: "2026-12-05",
            registered_count: 6,
          }),
          makeFunnelRow({
            recruiter_id: devId,
            family_id: FAMILY_SALES,
            period_date: "2026-12-05",
            registered_count: 10,
          }),
          makeFunnelRow({
            recruiter_id: ADMIN_ID,
            family_id: FAMILY_SALES,
            period_date: "2026-12-05",
            registered_count: 4,
          }),
        ],
        profiles: mixedProfiles,
        jobFamilies: FAMILIES,
        config: DEFAULT_SCORING_CONFIG,
        filters,
        now: new Date("2026-12-15T12:00:00.000Z"),
      });

      expect(data.recruiterOptions.map((o) => o.id)).not.toContain(devId);
      expect(data.recruiterOptions.map((o) => o.id)).not.toContain(ADMIN_ID);
      expect(data.recruiterOptions.map((o) => o.id)).not.toContain(viewerId);
      expect(data.recruiterBreakdown.map((r) => r.recruiterId)).toEqual([RECRUITER_A]);
      expect(data.heatmap.rows.map((r) => r.recruiterId)).not.toContain(devId);
    });
  });
});
