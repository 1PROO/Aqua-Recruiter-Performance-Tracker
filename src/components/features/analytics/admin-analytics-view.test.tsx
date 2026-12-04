import * as React from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import adminAr from "../../../../messages/admin.ar.json";
import analyticsAr from "../../../../messages/analytics.ar.json";
import uiAr from "../../../../messages/ui.ar.json";
import { DEFAULT_SCORING_CONFIG } from "@/lib/scoring";
import { AdminAnalyticsView } from "./admin-analytics-view";
import {
  buildAdminAnalyticsData,
  parseAdminAnalyticsFilters,
  type AdminProfileRowInput,
} from "./analytics-helpers";
import type { JobFamilyRowInput, RecruiterFunnelRowInput } from "./profile-helpers";

const mockReplace = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mockReplace,
    refresh: mockRefresh,
  }),
}));

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  mockReplace.mockClear();
  mockRefresh.mockClear();
});

function renderWithIntl(ui: React.ReactElement) {
  return render(
    <NextIntlClientProvider locale="ar" messages={{ ...uiAr, ...analyticsAr, ...adminAr }}>
      {ui}
    </NextIntlClientProvider>,
  );
}

const RECRUITER_A = "11111111-1111-4111-8111-111111111111";
const RECRUITER_B = "22222222-2222-4222-8222-222222222222";
const FAMILY_SALES = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const FAMILY_TECH = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

const SRC_LINKEDIN = "cccccccc-cccc-4ccc-8ccc-ccccccccccc1";
const SRC_FACEBOOK = "cccccccc-cccc-4ccc-8ccc-ccccccccccc2";

const PROFILES: AdminProfileRowInput[] = [
  { id: RECRUITER_A, display_name: "سارة محمود", role: "recruiter", is_active: true },
  { id: RECRUITER_B, display_name: "كريم عادل", role: "recruiter", is_active: true },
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

function buildSampleData() {
  const filters = parseAdminAnalyticsFilters(
    { preset: "this_month" },
    { now: new Date("2026-12-15T12:00:00.000Z") },
  );

  return buildAdminAnalyticsData({
    funnelRows: [
      makeFunnelRow({
        recruiter_id: RECRUITER_A,
        family_id: FAMILY_SALES,
        period_date: "2026-12-05",
        registered_count: 12,
        calls_count: 40,
        answered_calls_count: 32,
        interviews_scheduled_count: 10,
        interviews_attended_count: 8,
        accepted_count: 5,
        contracts_signed_count: 4,
        work_started_count: 4,
        retained_30d_count: 3,
        retention_matured_count: 4,
      }),
      makeFunnelRow({
        recruiter_id: RECRUITER_B,
        family_id: FAMILY_TECH,
        period_date: "2026-12-08",
        registered_count: 3,
        calls_count: 10,
        answered_calls_count: 8,
        interviews_scheduled_count: 2,
        interviews_attended_count: 1,
      }),
    ],
    profiles: PROFILES,
    jobFamilies: FAMILIES,
    behaviorRatings: [{ recruiter_id: RECRUITER_A, month: "2026-12-01", score: 88 }],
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
        occurred_at: "2026-12-02T10:00:00.000Z",
      },
      {
        candidate_id: "cand-1",
        event_type: "stage_changed",
        from_stage: "contacted",
        to_stage: "interview_scheduled",
        occurred_at: "2026-12-07T10:00:00.000Z",
      },
      {
        candidate_id: "cand-2",
        event_type: "registered",
        from_stage: null,
        to_stage: "new",
        occurred_at: "2026-12-03T10:00:00.000Z",
      },
    ],
    candidates: [
      {
        id: "cand-1",
        owner_id: RECRUITER_A,
        job_id: "job-1",
        request_id: "req-1",
        family_id: FAMILY_SALES,
        source_id: SRC_LINKEDIN,
        created_at: "2026-12-01T10:00:00.000Z",
        stage: "retained_30d",
      },
      {
        id: "cand-2",
        owner_id: RECRUITER_B,
        job_id: "job-2",
        request_id: "req-2",
        family_id: FAMILY_TECH,
        source_id: SRC_FACEBOOK,
        created_at: "2026-12-03T10:00:00.000Z",
        stage: "interview_scheduled",
      },
    ],
    sources: [
      { id: SRC_LINKEDIN, name_ar: "لينكدإن", name_en: "LinkedIn", is_active: true },
      { id: SRC_FACEBOOK, name_ar: "فيسبوك", name_en: "Facebook", is_active: true },
    ],
    employments: [
      {
        candidate_id: "cand-1",
        retention_status: "retained",
        work_started_at: "2026-12-09T08:00:00.000Z",
        retention_due_at: "2026-12-14T08:00:00.000Z",
      },
    ],
    now: new Date("2026-12-15T12:00:00.000Z"),
  });
}

describe("AdminAnalyticsView (E-05)", () => {
  it("renders KPIs with exact N% · num / den denominators, funnel chart, recruiter table, and min-sample family flags", () => {
    const data = buildSampleData();
    renderWithIntl(<AdminAnalyticsView data={data} />);

    expect(screen.getByText(analyticsAr.analytics.admin.title)).toBeTruthy();

    // KPI exact N% · num / den denominators
    expect(screen.getAllByText("80% · 40 / 50").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("75% · 9 / 12").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("80% · 4 / 5").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("75% · 3 / 4").length).toBeGreaterThanOrEqual(1);

    // FunnelChart title & steps
    expect(screen.getByText(analyticsAr.analytics.admin.funnelChart.title)).toBeTruthy();
    expect(screen.getByText(analyticsAr.analytics.admin.funnelChart.steps.registered)).toBeTruthy();

    // Recruiter breakdown table
    const recruiterCard = screen.getByTestId("recruiter-breakdown-card");
    expect(within(recruiterCard).getAllByText("سارة محمود").length).toBeGreaterThanOrEqual(1);
    expect(within(recruiterCard).getAllByText("كريم عادل").length).toBeGreaterThanOrEqual(1);
    expect(
      within(recruiterCard).getAllByText(analyticsAr.analytics.admin.recruiterTable.provisional)
        .length,
    ).toBeGreaterThanOrEqual(1);

    // Job family breakdown table marks < minSample cells cleanly
    const familyCard = screen.getByTestId("family-breakdown-card");
    expect(within(familyCard).getAllByText("المبيعات").length).toBeGreaterThanOrEqual(1);
    expect(within(familyCard).getAllByText("الفنيين").length).toBeGreaterThanOrEqual(1);
    expect(
      within(familyCard).getAllByText(analyticsAr.analytics.admin.familyTable.insufficientData)
        .length,
    ).toBeGreaterThanOrEqual(1);
    expect(within(familyCard).getAllByText("3 مرشح").length).toBeGreaterThanOrEqual(1);
  });

  it("updates URL searchParams when DateRangePicker preset is clicked", () => {
    const data = buildSampleData();
    renderWithIntl(<AdminAnalyticsView data={data} />);

    const thisWeekButton = screen.getByRole("button", {
      name: uiAr.ui.batch2.dateRange.presets.this_week,
    });
    fireEvent.click(thisWeekButton);

    expect(mockReplace).toHaveBeenCalledWith("/admin/analytics?preset=this_week");
  });

  it("switches to Time in Stage tab and renders bottleneck highlight, StageChip, n, avg/median days, and ProgressBar", () => {
    const data = buildSampleData();
    renderWithIntl(<AdminAnalyticsView data={data} />);

    const timeTab = screen.getByRole("tab", {
      name: analyticsAr.analytics.admin.tabs.timeInStage,
    });
    fireEvent.mouseDown(timeTab, { button: 0 });
    fireEvent.click(timeTab);

    const bottleneckCard = screen.getByTestId("bottleneck-highlight-card");
    expect(
      within(bottleneckCard).getByText(analyticsAr.analytics.admin.timeInStage.bottleneckLabel),
    ).toBeTruthy();

    const stagesCard = screen.getByTestId("time-in-stage-card");
    expect(
      within(stagesCard).getByText(analyticsAr.analytics.admin.timeInStage.bottleneckBadge),
    ).toBeTruthy();
    expect(within(stagesCard).getAllByText("1 انتقال").length).toBeGreaterThanOrEqual(2);
    expect(within(stagesCard).getByText("المتوسط: 5 يوم")).toBeTruthy();
    expect(within(stagesCard).getByText("الوسيط: 5 يوم")).toBeTruthy();
    expect(within(stagesCard).getAllByRole("progressbar").length).toBe(2);
  });

  it("switches to Sources tab and renders top volume, best retention, table denominators, and progress bars (E-06)", () => {
    const base = buildSampleData();
    const filters = parseAdminAnalyticsFilters(
      { preset: "this_month" },
      { now: new Date("2026-12-15T12:00:00.000Z") },
    );
    const data = buildAdminAnalyticsData({
      funnelRows: [],
      profiles: PROFILES,
      jobFamilies: FAMILIES,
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
          from_stage: "contacted",
          to_stage: "interview_scheduled",
          occurred_at: "2026-12-07T10:00:00.000Z",
        },
        {
          candidate_id: "cand-1",
          event_type: "stage_changed",
          from_stage: "interview_scheduled",
          to_stage: "interview_attended",
          occurred_at: "2026-12-08T10:00:00.000Z",
        },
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
          from_stage: "contacted",
          to_stage: "interview_scheduled",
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
          source_id: SRC_LINKEDIN,
          created_at: "2026-12-01T10:00:00.000Z",
          stage: "retained_30d",
        },
        {
          id: "cand-2",
          owner_id: RECRUITER_B,
          job_id: "job-2",
          request_id: "req-2",
          family_id: FAMILY_TECH,
          source_id: SRC_FACEBOOK,
          created_at: "2026-12-03T10:00:00.000Z",
          stage: "interview_scheduled",
        },
      ],
      sources: [
        { id: SRC_LINKEDIN, name_ar: "لينكدإن", name_en: "LinkedIn", is_active: true },
        { id: SRC_FACEBOOK, name_ar: "فيسبوك", name_en: "Facebook", is_active: true },
      ],
      employments: [
        {
          candidate_id: "cand-1",
          retention_status: "retained",
          work_started_at: "2026-12-09T08:00:00.000Z",
          retention_due_at: "2026-12-14T08:00:00.000Z",
        },
      ],
      now: new Date("2026-12-15T12:00:00.000Z"),
    });
    expect(base.sourceAnalysis.sources.length).toBeGreaterThanOrEqual(1);
    renderWithIntl(<AdminAnalyticsView data={data} />);

    const sourcesTab = screen.getByRole("tab", {
      name: analyticsAr.analytics.admin.tabs.sources,
    });
    fireEvent.mouseDown(sourcesTab, { button: 0 });
    fireEvent.click(sourcesTab);

    expect(screen.getByText(analyticsAr.analytics.admin.sources.stats.topVolumeTitle)).toBeTruthy();
    expect(
      screen.getByText(analyticsAr.analytics.admin.sources.stats.bestRetentionTitle),
    ).toBeTruthy();

    const sourcesCard = screen.getByTestId("sources-analysis-card");
    expect(within(sourcesCard).getAllByText("لينكدإن").length).toBeGreaterThanOrEqual(1);
    expect(within(sourcesCard).getAllByText("فيسبوك").length).toBeGreaterThanOrEqual(1);
    expect(within(sourcesCard).getAllByText("100% · 1 / 1").length).toBeGreaterThanOrEqual(1);
    expect(within(sourcesCard).getAllByText("0% · 0 / 1").length).toBeGreaterThanOrEqual(1);
    expect(within(sourcesCard).getAllByRole("progressbar").length).toBeGreaterThanOrEqual(4);
  });

  it("switches to Heatmap tab and renders accessible grid, recruiter profile links, scale steps, insufficient cells, and legend (E-07)", () => {
    const data = buildSampleData();
    renderWithIntl(<AdminAnalyticsView data={data} />);

    const heatmapTab = screen.getByRole("tab", {
      name: analyticsAr.analytics.admin.tabs.heatmap,
    });
    fireEvent.mouseDown(heatmapTab, { button: 0 });
    fireEvent.click(heatmapTab);

    const heatmapCard = screen.getByTestId("recruiter-family-heatmap-card");
    const grid = within(heatmapCard).getByRole("grid");
    expect(grid).toBeTruthy();

    // Recruiter name links cleanly to /profile/:id
    const saraLink = within(grid).getByRole("link", { name: "سارة محمود" });
    expect(saraLink.getAttribute("href")).toBe(`/profile/${RECRUITER_A}`);

    // Legend renders all 5 steps + insufficient data box
    const legend = within(heatmapCard).getByTestId("heatmap-legend");
    expect(within(legend).getByText(/ضعيف/)).toBeTruthy();
    expect(within(legend).getByText(/ممتاز/)).toBeTruthy();
    expect(within(legend).getByText(/بيانات غير كافية/)).toBeTruthy();

    // Sufficient cell (Recruiter A x Sales, 12 >= 5) prints score · 12 مرشح and scale class
    const sufficientCell = heatmapCard.querySelector(
      `[data-heatmap-cell="${RECRUITER_A}:${FAMILY_SALES}"]`,
    );
    expect(sufficientCell).toBeTruthy();
    expect(sufficientCell?.getAttribute("data-insufficient")).toBe("false");
    expect(sufficientCell?.textContent).toMatch(/^\d+ · 12 مرشح$/);
    expect(sufficientCell?.className).not.toContain("heatmap-insufficient");

    // Insufficient cell (Recruiter B x Tech, 3 < 5) uses .heatmap-insufficient and explicit text
    const insufficientCell = heatmapCard.querySelector(
      `[data-heatmap-cell="${RECRUITER_B}:${FAMILY_TECH}"]`,
    );
    expect(insufficientCell).toBeTruthy();
    expect(insufficientCell?.getAttribute("data-insufficient")).toBe("true");
    expect(insufficientCell?.textContent).toBe("بيانات غير كافية · 3 مرشح");
    expect(insufficientCell?.className).toContain("heatmap-insufficient");
  });

  it("renders empty states when there is no funnel or transition data", () => {
    const filters = parseAdminAnalyticsFilters(
      { preset: "this_month" },
      { now: new Date("2026-12-15T12:00:00.000Z") },
    );
    const emptyData = buildAdminAnalyticsData({
      funnelRows: [],
      profiles: [],
      jobFamilies: [],
      config: DEFAULT_SCORING_CONFIG,
      filters,
      events: [],
      candidates: [],
    });

    renderWithIntl(<AdminAnalyticsView data={emptyData} />);
    expect(screen.getByText(analyticsAr.analytics.admin.funnelChart.emptyTitle)).toBeTruthy();

    const timeTab = screen.getByRole("tab", {
      name: analyticsAr.analytics.admin.tabs.timeInStage,
    });
    fireEvent.mouseDown(timeTab, { button: 0 });
    fireEvent.click(timeTab);
    expect(screen.getByText(analyticsAr.analytics.admin.timeInStage.emptyTitle)).toBeTruthy();

    const sourcesTab = screen.getByRole("tab", {
      name: analyticsAr.analytics.admin.tabs.sources,
    });
    fireEvent.mouseDown(sourcesTab, { button: 0 });
    fireEvent.click(sourcesTab);
    expect(screen.getByText(analyticsAr.analytics.admin.sources.emptyTitle)).toBeTruthy();

    const heatmapTab = screen.getByRole("tab", {
      name: analyticsAr.analytics.admin.tabs.heatmap,
    });
    fireEvent.mouseDown(heatmapTab, { button: 0 });
    fireEvent.click(heatmapTab);
    expect(screen.getByText(analyticsAr.analytics.admin.heatmap.emptyTitle)).toBeTruthy();
  });

  it("renders error alert with retry action when loadError is true", () => {
    const data = buildSampleData();
    renderWithIntl(<AdminAnalyticsView data={data} loadError={true} />);

    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText(analyticsAr.analytics.admin.errorTitle)).toBeTruthy();

    const retryButton = screen.getByRole("button", {
      name: analyticsAr.analytics.admin.retry,
    });
    fireEvent.click(retryButton);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it("renders ExportReportsPanel with active filters and respects canViewPhones flag (E-08)", () => {
    const data = buildSampleData();
    const { rerender } = renderWithIntl(<AdminAnalyticsView data={data} />);

    // Default canViewPhones = false shows viewer phone-omission notice
    const panel = screen.getByTestId("export-reports-panel");
    expect(within(panel).getByTestId("viewer-phone-omission-notice")).toBeTruthy();

    const funnelLink = within(panel).getByRole("link", {
      name: adminAr.admin.export.reports.funnel.label,
    });
    expect(funnelLink.getAttribute("href")).toBe(
      "/api/reports/export?report=funnel&locale=ar&preset=this_month",
    );

    // When canViewPhones = true (admin), notice is omitted
    rerender(
      <NextIntlClientProvider locale="ar" messages={{ ...uiAr, ...analyticsAr, ...adminAr }}>
        <AdminAnalyticsView data={data} canViewPhones={true} />
      </NextIntlClientProvider>,
    );
    expect(screen.queryByTestId("viewer-phone-omission-notice")).toBeNull();
  });
});
