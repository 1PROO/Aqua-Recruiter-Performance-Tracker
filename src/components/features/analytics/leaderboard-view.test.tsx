import * as React from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it } from "vitest";
import analyticsAr from "../../../../messages/analytics.ar.json";
import uiAr from "../../../../messages/ui.ar.json";
import { DEFAULT_SCORING_CONFIG, parseScoringConfig } from "@/lib/scoring";
import {
  buildLeaderboardData,
  parseLeaderboardPeriod,
  resolveLeaderboardMonthKeys,
  type LeaderboardRowInput,
} from "./leaderboard-helpers";
import { LeaderboardView } from "./leaderboard-view";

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

function makeViewRow(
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

const FIXED_NOW = new Date("2026-12-15T12:00:00.000Z");

describe("leaderboard-helpers (E-03)", () => {
  it("parses period searchParam safely and computes Cairo month keys across UTC midnight boundaries", () => {
    expect(parseLeaderboardPeriod(undefined)).toBe("this_month");
    expect(parseLeaderboardPeriod("invalid")).toBe("this_month");
    expect(parseLeaderboardPeriod("last_month")).toBe("last_month");
    expect(parseLeaderboardPeriod(["all_time", "this_month"])).toBe("all_time");

    // 2026-11-30T22:30:00Z is 2026-12-01 00:30:00 in Africa/Cairo (UTC+2)
    const keys = resolveLeaderboardMonthKeys(new Date("2026-11-30T22:30:00.000Z"));
    expect(keys).toEqual({
      thisMonthKey: "2026-12-01",
      lastMonthKey: "2026-11-01",
      twoMonthsAgoKey: "2026-10-01",
    });
  });

  it("ranks recruiters using server-only behavior ratings without exposing behaviorScore in output props", () => {
    const rows: LeaderboardRowInput[] = [
      makeViewRow({
        recruiter_id: "r1",
        display_name: "سارة محمود",
        month_cairo: "2026-12-01",
        registered_count: 30,
        calls_count: 150,
        answered_calls_count: 100,
        interviews_scheduled_count: 15,
        interviews_attended_count: 14,
        accepted_count: 10,
        contracts_signed_count: 8,
        work_started_count: 6,
        retained_30d_count: 5,
        retention_matured_count: 6,
      }),
      makeViewRow({
        recruiter_id: "r1",
        display_name: "سارة محمود",
        month_cairo: "2026-11-01",
        registered_count: 15,
        calls_count: 60,
        interviews_scheduled_count: 10,
        interviews_attended_count: 5,
        accepted_count: 2,
        contracts_signed_count: 1,
      }),
      makeViewRow({
        recruiter_id: "r2",
        display_name: "كريم عادل",
        month_cairo: "2026-12-01",
        registered_count: 40,
        calls_count: 180,
        answered_calls_count: 130,
        interviews_scheduled_count: 12,
        interviews_attended_count: 11,
        accepted_count: 10,
        contracts_signed_count: 9,
        work_started_count: 7,
        retained_30d_count: 7,
        retention_matured_count: 7,
      }),
      makeViewRow({
        recruiter_id: "r3",
        display_name: "ندى حسن",
        month_cairo: "2026-12-01",
        registered_count: 3, // < minSample 5 => provisional
        calls_count: 15,
        interviews_scheduled_count: 2,
        interviews_attended_count: 2,
        accepted_count: 2,
        contracts_signed_count: 2,
      }),
    ];

    const result = buildLeaderboardData({
      rows,
      behaviorRatings: [
        { recruiter_id: "r1", month: "2026-12-01", score: 95 },
        { recruiter_id: "r1", month: "2026-11-01", score: 70 },
        { recruiter_id: "r2", month: "2026-12-01", score: 90 },
      ],
      config: DEFAULT_SCORING_CONFIG,
      period: "this_month",
      currentUserId: "r1",
      currentUserRole: "recruiter",
      now: FIXED_NOW,
    });

    expect(result.totalTeamCount).toBe(3);
    expect(result.entries.map((entry) => entry.recruiterId)).toEqual(["r2", "r1", "r3"]);
    expect(result.entries[0]?.rank).toBe(1);
    expect(result.entries[1]?.rank).toBe(2);
    expect(result.entries[2]?.rank).toBe(3);
    expect(result.entries[2]?.isProvisional).toBe(true);
    expect(result.currentUserEntry?.recruiterId).toBe("r1");
    expect(result.currentUserEntry?.isCurrentUser).toBe(true);

    // Privacy: behaviorScore must NEVER be serialized onto client entry objects
    for (const entry of result.entries) {
      expect("behaviorScore" in entry).toBe(false);
    }

    // Recruiter can only link to own profile
    expect(result.entries[0]?.canViewProfile).toBe(false);
    expect(result.entries[1]?.canViewProfile).toBe(true);
    expect(result.entries[2]?.canViewProfile).toBe(false);

    // Badges computed accurately including most_improved for r1
    expect(result.badges.some((b) => b.badgeId === "most_improved" && b.recruiterId === "r1")).toBe(
      true,
    );
    expect(result.badges.some((b) => b.badgeId === "top_interviews" && b.recruiterId === "r1")).toBe(
      true,
    );
    expect(result.badges.some((b) => b.badgeId === "call_champion" && b.recruiterId === "r2")).toBe(
      true,
    );
  });

  it("filters rows on the server for recruiter in top3_plus_me mode while keeping full ranking for admin and viewer", () => {
    const rows: LeaderboardRowInput[] = [
      makeViewRow({
        recruiter_id: "r1",
        display_name: "أحمد 1",
        registered_count: 50,
        calls_count: 180,
        interviews_scheduled_count: 10,
        interviews_attended_count: 10,
        accepted_count: 10,
        contracts_signed_count: 10,
        retained_30d_count: 10,
        retention_matured_count: 10,
      }),
      makeViewRow({
        recruiter_id: "r2",
        display_name: "سارة 2",
        registered_count: 40,
        calls_count: 150,
        interviews_scheduled_count: 10,
        interviews_attended_count: 9,
        accepted_count: 8,
        contracts_signed_count: 8,
        retained_30d_count: 7,
        retention_matured_count: 8,
      }),
      makeViewRow({
        recruiter_id: "r3",
        display_name: "ياسر 3",
        registered_count: 30,
        calls_count: 120,
        interviews_scheduled_count: 10,
        interviews_attended_count: 8,
        accepted_count: 7,
        contracts_signed_count: 6,
        retained_30d_count: 5,
        retention_matured_count: 6,
      }),
      makeViewRow({
        recruiter_id: "r4",
        display_name: "كريم 4",
        registered_count: 20,
        calls_count: 80,
        interviews_scheduled_count: 10,
        interviews_attended_count: 6,
        accepted_count: 5,
        contracts_signed_count: 4,
      }),
      makeViewRow({
        recruiter_id: "r5",
        display_name: "منى 5",
        registered_count: 10,
        calls_count: 30,
        interviews_scheduled_count: 10,
        interviews_attended_count: 4,
        accepted_count: 2,
        contracts_signed_count: 1,
      }),
    ];

    const top3Config = parseScoringConfig([{ key: "leaderboard_mode", value: "top3_plus_me" }]);

    const recruiterView = buildLeaderboardData({
      rows,
      config: top3Config,
      period: "this_month",
      currentUserId: "r5",
      currentUserRole: "recruiter",
      now: FIXED_NOW,
    });

    expect(recruiterView.isTop3Filtered).toBe(true);
    expect(recruiterView.totalTeamCount).toBe(5);
    // Server payload excludes r4 completely and preserves r5's true rank #5
    expect(recruiterView.entries.map((e) => e.recruiterId)).toEqual(["r1", "r2", "r3", "r5"]);
    expect(recruiterView.entries[3]?.rank).toBe(5);
    expect(recruiterView.currentUserEntry?.rank).toBe(5);

    // Admin and Viewer still receive full list and profile links for all recruiters
    const viewerView = buildLeaderboardData({
      rows,
      config: top3Config,
      period: "this_month",
      currentUserId: "viewer-1",
      currentUserRole: "viewer",
      now: FIXED_NOW,
    });

    expect(viewerView.isTop3Filtered).toBe(false);
    expect(viewerView.entries).toHaveLength(5);
    expect(viewerView.currentUserEntry).toBeNull();
    expect(viewerView.entries.every((e) => e.canViewProfile)).toBe(true);
  });

  it("aggregates across all months when period is all_time and returns empty on empty month", () => {
    const rows: LeaderboardRowInput[] = [
      makeViewRow({
        recruiter_id: "r1",
        display_name: "سارة",
        month_cairo: "2026-11-01",
        registered_count: 20,
        calls_count: 90,
      }),
      makeViewRow({
        recruiter_id: "r1",
        display_name: "سارة",
        month_cairo: "2026-12-01",
        registered_count: 25,
        calls_count: 100,
      }),
    ];

    const allTime = buildLeaderboardData({
      rows,
      config: DEFAULT_SCORING_CONFIG,
      period: "all_time",
      currentUserId: "admin-1",
      currentUserRole: "admin",
      now: FIXED_NOW,
    });
    expect(allTime.entries[0]?.counts.registered).toBe(45);
    expect(allTime.entries[0]?.counts.calls).toBe(190);

    const emptyPrev = buildLeaderboardData({
      rows: [rows[1]!],
      config: DEFAULT_SCORING_CONFIG,
      period: "last_month",
      currentUserId: "admin-1",
      currentUserRole: "admin",
      now: FIXED_NOW,
    });
    expect(emptyPrev.entries).toEqual([]);
  });
});

describe("LeaderboardView (E-03)", () => {
  it("renders period selector, pinned own row, badges banner, counts, and role-safe profile links", () => {
    const rows: LeaderboardRowInput[] = [
      makeViewRow({
        recruiter_id: "r1",
        display_name: "كريم عادل",
        registered_count: 40,
        calls_count: 180,
        interviews_scheduled_count: 12,
        interviews_attended_count: 11,
        accepted_count: 10,
        contracts_signed_count: 9,
        retained_30d_count: 7,
        retention_matured_count: 7,
      }),
      makeViewRow({
        recruiter_id: "r2",
        display_name: "سارة محمود",
        registered_count: 25,
        calls_count: 120,
        interviews_scheduled_count: 10,
        interviews_attended_count: 8,
        accepted_count: 6,
        contracts_signed_count: 5,
        retained_30d_count: 4,
        retention_matured_count: 5,
      }),
      makeViewRow({
        recruiter_id: "r3",
        display_name: "ندى حسن",
        registered_count: 12,
        calls_count: 70,
        interviews_scheduled_count: 6,
        interviews_attended_count: 5,
        accepted_count: 3,
        contracts_signed_count: 2,
      }),
      makeViewRow({
        recruiter_id: "r4",
        display_name: "رامي نبيل",
        registered_count: 3,
        calls_count: 15,
        interviews_scheduled_count: 2,
        interviews_attended_count: 1,
        accepted_count: 1,
        contracts_signed_count: 1,
      }),
    ];

    const top3Config = parseScoringConfig([{ key: "leaderboard_mode", value: "top3_plus_me" }]);
    const data = buildLeaderboardData({
      rows,
      config: top3Config,
      period: "this_month",
      currentUserId: "r4",
      currentUserRole: "recruiter",
      now: FIXED_NOW,
    });

    const { container } = renderWithIntl(
      <LeaderboardView
        period="this_month"
        entries={data.entries}
        currentUserEntry={data.currentUserEntry}
        badges={data.badges}
        summary={data.summary}
        isTop3Filtered={data.isTop3Filtered}
        totalTeamCount={data.totalTeamCount}
      />,
    );

    expect(screen.getByText(analyticsAr.analytics.leaderboard.title)).toBeTruthy();

    // Period selector links
    const thisMonthLink = screen.getByRole("link", {
      name: analyticsAr.analytics.leaderboard.periods.this_month,
    });
    expect(thisMonthLink.getAttribute("href")).toBe("/leaderboard?period=this_month");
    expect(thisMonthLink.getAttribute("aria-current")).toBe("page");

    const lastMonthLink = screen.getByRole("link", {
      name: analyticsAr.analytics.leaderboard.periods.last_month,
    });
    expect(lastMonthLink.getAttribute("href")).toBe("/leaderboard?period=last_month");

    // Pinned own row section
    const pinnedSection = screen.getByTestId("pinned-own-row");
    expect(within(pinnedSection).getByText("رامي نبيل")).toBeTruthy();
    expect(within(pinnedSection).getByText(analyticsAr.analytics.leaderboard.provisionalLabel)).toBeTruthy();

    // Profile link only exists for own row (r4), NOT for r1/r2/r3
    const profileLinks = screen
      .getAllByRole("link")
      .filter((link) => link.getAttribute("href")?.startsWith("/profile/"));
    expect(profileLinks.every((link) => link.getAttribute("href") === "/profile/r4")).toBe(true);

    // Top 3 + me notice shown
    expect(screen.getByText(/يتم عرض المراكز الثلاثة الأولى/)).toBeTruthy();

    // Badges banner rendered
    expect(screen.getByText(analyticsAr.analytics.badges.sectionTitle)).toBeTruthy();

    // Zero shaming/danger classes on rank rows
    const rankRows = container.querySelectorAll('[data-slot="rank-row"]');
    expect(rankRows.length).toBeGreaterThan(0);
    rankRows.forEach((row) => {
      expect(row.className).not.toContain("danger");
    });
  });

  it("renders EmptyState on empty entries and error state on loadError", () => {
    renderWithIntl(
      <LeaderboardView
        period="last_month"
        entries={[]}
        currentUserEntry={null}
        badges={[]}
        summary={{
          teamCount: 0,
          totalRegistered: 0,
          totalInterviewsAttended: 0,
          totalContracts: 0,
          totalRetained30d: 0,
        }}
        isTop3Filtered={false}
        totalTeamCount={0}
      />,
    );

    expect(screen.getByText(analyticsAr.analytics.leaderboard.emptyTitle)).toBeTruthy();
    cleanup();

    renderWithIntl(
      <LeaderboardView
        period="this_month"
        entries={[]}
        currentUserEntry={null}
        badges={[]}
        summary={{
          teamCount: 0,
          totalRegistered: 0,
          totalInterviewsAttended: 0,
          totalContracts: 0,
          totalRetained30d: 0,
        }}
        isTop3Filtered={false}
        totalTeamCount={0}
        loadError={true}
      />,
    );

    expect(screen.getByText(analyticsAr.analytics.leaderboard.errorTitle)).toBeTruthy();
  });
});
