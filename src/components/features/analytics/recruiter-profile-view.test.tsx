import * as React from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it } from "vitest";
import analyticsAr from "../../../../messages/analytics.ar.json";
import uiAr from "../../../../messages/ui.ar.json";
import { DEFAULT_SCORING_CONFIG } from "@/lib/scoring";
import type { LeaderboardRowInput } from "./leaderboard-helpers";
import {
  buildRecruiterProfileData,
  resolveLastSixCairoMonthKeys,
  type BehaviorRatingDetailInput,
  type JobFamilyRowInput,
  type ProfileSummaryInput,
  type RecruiterFunnelRowInput,
} from "./profile-helpers";
import { RecruiterProfileView } from "./recruiter-profile-view";

afterEach(() => {
  cleanup();
});

function renderWithIntl(ui: React.ReactElement) {
  return render(
    <NextIntlClientProvider locale="ar" messages={{ ...uiAr, ...analyticsAr }}>
      {ui}
    </NextIntlClientProvider>,
  );
}

const FIXED_NOW = new Date("2026-12-15T12:00:00.000Z");

const TARGET_PROFILE: ProfileSummaryInput = {
  id: "11111111-1111-4111-8111-111111111111",
  username: "sara.mahmoud",
  display_name: "سارة محمود",
  role: "recruiter",
  avatar_url: null,
  is_active: true,
  created_at: "2026-06-01T10:00:00.000Z",
};

const FAMILIES: JobFamilyRowInput[] = [
  { id: "fam-sales", name_ar: "المبيعات", name_en: "Sales", sort_order: 1 },
  { id: "fam-tech", name_ar: "الفنيين", name_en: "Technicians", sort_order: 2 },
  { id: "fam-ops", name_ar: "التشغيل", name_en: "Operations", sort_order: 3 },
];

function makeFunnelRow(
  overrides: Partial<RecruiterFunnelRowInput> = {},
): RecruiterFunnelRowInput {
  return {
    recruiter_id: TARGET_PROFILE.id,
    family_id: "fam-sales",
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

function makeLeaderboardRow(
  overrides: Partial<LeaderboardRowInput> & Pick<LeaderboardRowInput, "recruiter_id" | "display_name">,
): LeaderboardRowInput {
  return {
    avatar_url: null,
    month_cairo: "2026-12-01",
    volume_type: "bulk",
    registered_count: 0,
    calls_count: 0,
    answered_calls_count: 0,
    interviews_scheduled_count: 0,
    interviews_attended_count: 0,
    sent_to_manager_count: 0,
    accepted_count: 0,
    contracts_signed_count: 0,
    work_started_count: 0,
    retained_30d_count: 0,
    retention_matured_count: 0,
    speed_days_sum: 0,
    speed_sample_count: 0,
    ...overrides,
  };
}

describe("profile-helpers (E-02)", () => {
  it("resolves last 6 Cairo month keys across UTC midnight boundaries", () => {
    // 2026-11-30T22:30:00Z is 2026-12-01 00:30:00 in Africa/Cairo
    const keys = resolveLastSixCairoMonthKeys(new Date("2026-11-30T22:30:00.000Z"));
    expect(keys).toEqual([
      "2026-07-01",
      "2026-08-01",
      "2026-09-01",
      "2026-10-01",
      "2026-11-01",
      "2026-12-01",
    ]);
  });

  it("computes score, KPI denominators, 6-month trend, strongest job families (min-sample aware), behavior card, and monthly badges", () => {
    const funnelRows: RecruiterFunnelRowInput[] = [
      // Strong sufficient family in Dec 2026 (Sales, n=12 >= 5)
      makeFunnelRow({
        family_id: "fam-sales",
        period_date: "2026-12-05",
        registered_count: 12,
        calls_count: 40,
        answered_calls_count: 30,
        interviews_scheduled_count: 10,
        interviews_attended_count: 9,
        accepted_count: 8,
        contracts_signed_count: 7,
        work_started_count: 6,
        retained_30d_count: 5,
        retention_matured_count: 6,
      }),
      // Sufficient but lower-scoring family in Dec 2026 (Tech, n=6 >= 5)
      makeFunnelRow({
        family_id: "fam-tech",
        period_date: "2026-12-08",
        registered_count: 6,
        calls_count: 20,
        answered_calls_count: 10,
        interviews_scheduled_count: 4,
        interviews_attended_count: 2,
        accepted_count: 1,
        contracts_signed_count: 1,
        work_started_count: 1,
        retained_30d_count: 0,
        retention_matured_count: 1,
      }),
      // Insufficient-sample family in Dec 2026 (Ops, n=2 < 5)
      makeFunnelRow({
        family_id: "fam-ops",
        period_date: "2026-12-09",
        registered_count: 2,
        calls_count: 5,
        answered_calls_count: 5,
        interviews_scheduled_count: 2,
        interviews_attended_count: 2,
        accepted_count: 2,
        contracts_signed_count: 2,
        work_started_count: 2,
        retained_30d_count: 2,
        retention_matured_count: 2,
      }),
      // Historical Nov 2026 row for 6-month trend
      makeFunnelRow({
        family_id: "fam-sales",
        period_date: "2026-11-12",
        registered_count: 10,
        calls_count: 30,
        answered_calls_count: 20,
        interviews_scheduled_count: 6,
        interviews_attended_count: 4,
        accepted_count: 3,
        contracts_signed_count: 2,
      }),
    ];

    const targetBehaviorRatings: BehaviorRatingDetailInput[] = [
      {
        month: "2026-12-01",
        score: 92,
        note: "التزام ممتاز في المتابعة اليومية",
        created_at: "2026-12-10T09:00:00.000Z",
      },
      {
        month: "2026-11-01",
        score: 75,
        note: null,
        created_at: "2026-11-28T09:00:00.000Z",
      },
    ];

    const leaderboardRows: LeaderboardRowInput[] = [
      makeLeaderboardRow({
        recruiter_id: TARGET_PROFILE.id,
        display_name: TARGET_PROFILE.display_name,
        month_cairo: "2026-12-01",
        registered_count: 20,
        calls_count: 65,
        answered_calls_count: 45,
        interviews_scheduled_count: 16,
        interviews_attended_count: 13,
        accepted_count: 11,
        contracts_signed_count: 10,
        work_started_count: 9,
        retained_30d_count: 7,
        retention_matured_count: 9,
      }),
      makeLeaderboardRow({
        recruiter_id: "22222222-2222-4222-8222-222222222222",
        display_name: "كريم عادل",
        month_cairo: "2026-12-01",
        registered_count: 8,
        calls_count: 25,
        interviews_scheduled_count: 5,
        interviews_attended_count: 3,
        accepted_count: 2,
        contracts_signed_count: 1,
        work_started_count: 1,
        retained_30d_count: 0,
        retention_matured_count: 1,
      }),
    ];

    const result = buildRecruiterProfileData({
      targetProfile: TARGET_PROFILE,
      funnelRows,
      jobFamilies: FAMILIES,
      targetBehaviorRatings,
      leaderboardRows,
      teamBehaviorRatings: [
        { recruiter_id: TARGET_PROFILE.id, month: "2026-12-01", score: 92 },
        { recruiter_id: TARGET_PROFILE.id, month: "2026-11-01", score: 75 },
      ],
      config: DEFAULT_SCORING_CONFIG,
      period: "this_month",
      currentUserId: TARGET_PROFILE.id,
      currentUserRole: "recruiter",
      now: FIXED_NOW,
    });

    expect(result.overallScore).not.toBeNull();
    expect(result.sampleCount).toBe(20);
    expect(result.behaviorCard).toEqual({
      monthKey: "2026-12-01",
      score: 92,
      note: "التزام ممتاز في المتابعة اليومية",
      ratedAt: "2026-12-10T09:00:00.000Z",
    });

    // KPI denominators
    expect(result.kpis.callsCount).toBe(65);
    expect(result.kpis.reachRate).toEqual({ ratePct: 69, numerator: 45, denominator: 65 });
    expect(result.kpis.interviewsAttendedCount).toBe(13);
    expect(result.kpis.showRate).toEqual({ ratePct: 81, numerator: 13, denominator: 16 });
    expect(result.kpis.contractsSignedCount).toBe(10);
    expect(result.kpis.contractRate).toEqual({ ratePct: 91, numerator: 10, denominator: 11 });
    expect(result.kpis.retained30dCount).toBe(7);
    expect(result.kpis.retentionRate).toEqual({ ratePct: 78, numerator: 7, denominator: 9 });

    // Sequential funnel steps
    expect(result.funnel).toEqual({
      registered: 20,
      interview_scheduled: 16,
      interview_attended: 13,
      accepted: 11,
      contract_signed: 10,
      working: 9,
      retained_30d: 7,
    });

    // 6-month trend chronologically
    expect(result.trend).toHaveLength(6);
    expect(result.trend.map((m) => m.monthKey)).toEqual([
      "2026-07-01",
      "2026-08-01",
      "2026-09-01",
      "2026-10-01",
      "2026-11-01",
      "2026-12-01",
    ]);
    expect(result.trend[5]?.hiresCount).toBe(10);
    expect(result.trend[5]?.score).toBeGreaterThan(result.trend[4]?.score ?? 0);

    // Job families sorted strongest sufficient first, insufficient last
    expect(result.jobFamilies.map((f) => f.familyId)).toEqual([
      "fam-sales",
      "fam-tech",
      "fam-ops",
    ]);
    expect(result.jobFamilies[0]?.hasSufficientSample).toBe(true);
    expect(result.jobFamilies[1]?.hasSufficientSample).toBe(true);
    expect(result.jobFamilies[2]?.hasSufficientSample).toBe(false);
    expect(result.jobFamilies[2]?.sampleCount).toBe(2);

    // Monthly badges earned across team leaderboard
    expect(result.badges.some((b) => b.badgeId === "top_scorer")).toBe(true);
    expect(result.badges.some((b) => b.badgeId === "top_interviews")).toBe(true);
    expect(result.badges.some((b) => b.badgeId === "call_champion")).toBe(true);
  });

  it("returns empty trend and null funnel when recruiter has zero activity", () => {
    const result = buildRecruiterProfileData({
      targetProfile: TARGET_PROFILE,
      funnelRows: [],
      jobFamilies: FAMILIES,
      targetBehaviorRatings: [],
      leaderboardRows: [],
      config: DEFAULT_SCORING_CONFIG,
      period: "this_month",
      currentUserId: TARGET_PROFILE.id,
      currentUserRole: "recruiter",
      now: FIXED_NOW,
    });

    expect(result.overallScore).toBeNull();
    expect(result.behaviorCard).toBeNull();
    expect(result.funnel).toBeNull();
    expect(result.trend).toEqual([]);
    expect(result.jobFamilies).toEqual([]);
    expect(result.badges).toEqual([]);
  });
});

describe("RecruiterProfileView (E-02)", () => {
  it("renders profile header, behavior rating card, KPI denominators, funnel, trend, job families with insufficient-data rule, and monthly badges", () => {
    const data = buildRecruiterProfileData({
      targetProfile: TARGET_PROFILE,
      funnelRows: [
        makeFunnelRow({
          family_id: "fam-sales",
          period_date: "2026-12-05",
          registered_count: 10,
          calls_count: 50,
          answered_calls_count: 40,
          interviews_scheduled_count: 10,
          interviews_attended_count: 8,
          accepted_count: 5,
          contracts_signed_count: 4,
          work_started_count: 4,
          retained_30d_count: 3,
          retention_matured_count: 4,
        }),
        makeFunnelRow({
          family_id: "fam-ops",
          period_date: "2026-12-06",
          registered_count: 3,
          calls_count: 10,
        }),
      ],
      jobFamilies: FAMILIES,
      targetBehaviorRatings: [
        {
          month: "2026-12-01",
          score: 88,
          note: "تواصل سريع ومنظم",
          created_at: "2026-12-12T10:00:00.000Z",
        },
      ],
      leaderboardRows: [
        makeLeaderboardRow({
          recruiter_id: TARGET_PROFILE.id,
          display_name: TARGET_PROFILE.display_name,
          registered_count: 13,
          calls_count: 60,
          answered_calls_count: 40,
          interviews_scheduled_count: 10,
          interviews_attended_count: 8,
          accepted_count: 5,
          contracts_signed_count: 4,
          work_started_count: 4,
          retained_30d_count: 3,
          retention_matured_count: 4,
        }),
      ],
      teamBehaviorRatings: [
        { recruiter_id: TARGET_PROFILE.id, month: "2026-12-01", score: 88 },
      ],
      config: DEFAULT_SCORING_CONFIG,
      period: "this_month",
      currentUserId: TARGET_PROFILE.id,
      currentUserRole: "recruiter",
      now: FIXED_NOW,
    });

    renderWithIntl(<RecruiterProfileView data={data} />);

    // Identity & username
    expect(screen.getByText("سارة محمود")).toBeTruthy();
    expect(screen.getByText("@sara.mahmoud")).toBeTruthy();

    // Period selector
    const thisMonthLink = screen.getByRole("link", {
      name: analyticsAr.analytics.profile.periods.this_month,
    });
    expect(thisMonthLink.getAttribute("href")).toBe(
      `/profile/${TARGET_PROFILE.id}?period=this_month`,
    );
    expect(thisMonthLink.getAttribute("aria-current")).toBe("page");

    // Current month behavior rating card
    const behaviorCard = screen.getByTestId("behavior-rating-card");
    expect(within(behaviorCard).getByText("88 / 100")).toBeTruthy();
    expect(within(behaviorCard).getByText("تواصل سريع ومنظم")).toBeTruthy();

    // KPI denominators
    expect(screen.getByText("نسبة الرد: 67% · 40 / 60")).toBeTruthy();
    expect(screen.getByText("نسبة الحضور: 80% · 8 / 10")).toBeTruthy();
    expect(screen.getByText("نسبة التعاقد: 80% · 4 / 5")).toBeTruthy();
    expect(screen.getByText("نسبة الاستمرارية: 75% · 3 / 4")).toBeTruthy();

    // FunnelChart sequential steps
    expect(screen.getByText(analyticsAr.analytics.profile.funnel.title)).toBeTruthy();
    expect(screen.getByText(analyticsAr.analytics.profile.funnel.steps.registered)).toBeTruthy();
    expect(screen.getByText(analyticsAr.analytics.profile.funnel.steps.retained_30d)).toBeTruthy();

    // TrendChart accessible summary
    expect(
      screen.getByRole("heading", { name: analyticsAr.analytics.profile.trend.title }),
    ).toBeTruthy();

    // Strongest Job Families with ProgressBar vs بيانات غير كافية + 3 مرشح
    const familiesCard = screen.getByTestId("job-families-card");
    expect(within(familiesCard).getByRole("progressbar")).toBeTruthy();
    expect(within(familiesCard).getByText("بيانات غير كافية")).toBeTruthy();
    expect(within(familiesCard).getByText("3 مرشح")).toBeTruthy();

    // Monthly badges
    const badgesCard = screen.getByTestId("monthly-badges-card");
    expect(
      within(badgesCard).getByText(analyticsAr.analytics.badges.items.top_scorer.title),
    ).toBeTruthy();
  });

  it("renders non-recruiter profile card with active recruiters quick switcher", () => {
    renderWithIntl(
      <RecruiterProfileView
        data={null}
        nonRecruiterProfile={{
          id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          username: "owner.viewer",
          displayName: "أحمد المالك",
          role: "viewer",
          avatarUrl: null,
          isActive: true,
          createdAt: "2026-05-01T10:00:00.000Z",
        }}
        activeRecruiters={[
          {
            id: TARGET_PROFILE.id,
            username: TARGET_PROFILE.username,
            displayName: TARGET_PROFILE.display_name,
            avatarUrl: null,
          },
        ]}
      />,
    );

    expect(screen.getByText("أحمد المالك")).toBeTruthy();
    expect(screen.getByText(analyticsAr.analytics.profile.switcher.title)).toBeTruthy();
    const recruiterLink = screen.getByRole("link", { name: /سارة محمود/ });
    expect(recruiterLink.getAttribute("href")).toBe(`/profile/${TARGET_PROFILE.id}`);
  });

  it("renders developer profile cleanly with developer role badge and active recruiters switcher", () => {
    renderWithIntl(
      <RecruiterProfileView
        data={null}
        nonRecruiterProfile={{
          id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          username: "dev.user",
          displayName: "طارق المطور",
          role: "developer",
          avatarUrl: null,
          isActive: true,
          createdAt: "2026-05-01T10:00:00.000Z",
        }}
        activeRecruiters={[
          {
            id: TARGET_PROFILE.id,
            username: TARGET_PROFILE.username,
            displayName: TARGET_PROFILE.display_name,
            avatarUrl: null,
          },
        ]}
      />,
    );

    expect(screen.getByText("طارق المطور")).toBeTruthy();
    expect(screen.getByText(analyticsAr.analytics.profile.roles.developer)).toBeTruthy();
    expect(screen.getByText(analyticsAr.analytics.profile.switcher.title)).toBeTruthy();
  });

  it("renders error state cleanly when loadError is true", () => {
    renderWithIntl(<RecruiterProfileView data={null} loadError={true} />);
    expect(screen.getByText(analyticsAr.analytics.profile.errorTitle)).toBeTruthy();
  });
});
