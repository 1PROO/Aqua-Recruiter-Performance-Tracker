import { describe, expect, it } from "vitest";
import {
  computeMonthlyBadges,
  EMPTY_FUNNEL_COUNTS,
  getBadgesForRecruiter,
  type FunnelCounts,
  type MonthlyBadgeInputEntry,
} from "./index";

function makeCounts(overrides: Partial<FunnelCounts> = {}): FunnelCounts {
  return {
    ...EMPTY_FUNNEL_COUNTS,
    ...overrides,
  };
}

function makeEntry(
  overrides: Partial<MonthlyBadgeInputEntry> & Pick<MonthlyBadgeInputEntry, "recruiterId">,
): MonthlyBadgeInputEntry {
  return {
    displayName: `Recruiter ${overrides.recruiterId}`,
    counts: EMPTY_FUNNEL_COUNTS,
    score: null,
    hasSufficientSample: false,
    previousScore: null,
    ...overrides,
  };
}

describe("computeMonthlyBadges & getBadgesForRecruiter (E-04)", () => {
  it("returns empty array for empty entries or empty month with zero activity", () => {
    expect(computeMonthlyBadges([], 5)).toEqual([]);

    const emptyMonth = [
      makeEntry({ recruiterId: "r1", score: null, hasSufficientSample: false }),
      makeEntry({ recruiterId: "r2", score: 0, hasSufficientSample: false }),
    ];
    expect(computeMonthlyBadges(emptyMonth, 5)).toEqual([]);
  });

  it("awards all 5 monthly badges cleanly when distinct winners exist", () => {
    const entries: MonthlyBadgeInputEntry[] = [
      makeEntry({
        recruiterId: "r1",
        displayName: "سارة",
        counts: makeCounts({
          registered_count: 20,
          calls_count: 110,
          interviews_scheduled_count: 16,
          interviews_attended_count: 14,
          retained_30d_count: 3,
          retention_matured_count: 5,
        }),
        score: 82,
        hasSufficientSample: true,
        previousScore: 80,
      }),
      makeEntry({
        recruiterId: "r2",
        displayName: "كريم",
        counts: makeCounts({
          registered_count: 18,
          calls_count: 190,
          interviews_scheduled_count: 10,
          interviews_attended_count: 9,
          retained_30d_count: 5,
          retention_matured_count: 5,
        }),
        score: 91,
        hasSufficientSample: true,
        previousScore: 85,
      }),
      makeEntry({
        recruiterId: "r3",
        displayName: "ندى",
        counts: makeCounts({
          registered_count: 12,
          calls_count: 85,
          interviews_scheduled_count: 8,
          interviews_attended_count: 6,
          retained_30d_count: 2,
          retention_matured_count: 5,
        }),
        score: 79,
        hasSufficientSample: true,
        previousScore: 61, // +18 delta
      }),
    ];

    const badges = computeMonthlyBadges(entries, 5);

    expect(badges).toEqual([
      {
        badgeId: "top_scorer",
        recruiterId: "r2",
        displayName: "كريم",
        metricValue: 91,
        denominator: 100,
      },
      {
        badgeId: "top_interviews",
        recruiterId: "r1",
        displayName: "سارة",
        metricValue: 14,
        denominator: 16,
      },
      {
        badgeId: "best_retention",
        recruiterId: "r2",
        displayName: "كريم",
        metricValue: 100,
        denominator: 5,
      },
      {
        badgeId: "most_improved",
        recruiterId: "r3",
        displayName: "ندى",
        metricValue: 18,
        denominator: null,
      },
      {
        badgeId: "call_champion",
        recruiterId: "r2",
        displayName: "كريم",
        metricValue: 190,
        denominator: null,
      },
    ]);

    expect(getBadgesForRecruiter(badges, "r2").map((b) => b.badgeId)).toEqual([
      "top_scorer",
      "best_retention",
      "call_champion",
    ]);
    expect(getBadgesForRecruiter(badges, "r1").map((b) => b.badgeId)).toEqual(["top_interviews"]);
    expect(getBadgesForRecruiter(badges, "unknown")).toEqual([]);
  });

  it("enforces minSample for top_scorer and prefers minSample >= matured for best_retention with matured tie-breaker", () => {
    const entries: MonthlyBadgeInputEntry[] = [
      // Insufficient sample should NOT win top_scorer even with score 100
      makeEntry({
        recruiterId: "r-small",
        displayName: "مبتدئ",
        counts: makeCounts({
          registered_count: 2,
          retained_30d_count: 1,
          retention_matured_count: 1, // 100% but < minSample 5
        }),
        score: 100,
        hasSufficientSample: false,
      }),
      makeEntry({
        recruiterId: "r-qualified-a",
        displayName: "أحمد",
        counts: makeCounts({
          registered_count: 10,
          retained_30d_count: 4,
          retention_matured_count: 5, // 80% with 5 matured
        }),
        score: 84,
        hasSufficientSample: true,
      }),
      makeEntry({
        recruiterId: "r-qualified-b",
        displayName: "منى",
        counts: makeCounts({
          registered_count: 12,
          retained_30d_count: 8,
          retention_matured_count: 10, // 80% with 10 matured -> wins tie-break!
        }),
        score: 81,
        hasSufficientSample: true,
      }),
    ];

    const badges = computeMonthlyBadges(entries, 5);
    const topScorer = badges.find((b) => b.badgeId === "top_scorer");
    const bestRetention = badges.filter((b) => b.badgeId === "best_retention");

    expect(topScorer?.recruiterId).toBe("r-qualified-a");
    expect(bestRetention).toEqual([
      {
        badgeId: "best_retention",
        recruiterId: "r-qualified-b",
        displayName: "منى",
        metricValue: 80,
        denominator: 10,
      },
    ]);
  });

  it("falls back to >=1 matured retention if nobody meets minSample, tie-broken by matured count", () => {
    const entries: MonthlyBadgeInputEntry[] = [
      makeEntry({
        recruiterId: "r1",
        counts: makeCounts({ retained_30d_count: 1, retention_matured_count: 1 }),
      }),
      makeEntry({
        recruiterId: "r2",
        counts: makeCounts({ retained_30d_count: 3, retention_matured_count: 3 }),
      }),
      makeEntry({
        recruiterId: "r3",
        counts: makeCounts({ retained_30d_count: 0, retention_matured_count: 4 }),
      }),
    ];

    const badges = computeMonthlyBadges(entries, 5);
    expect(badges).toEqual([
      {
        badgeId: "best_retention",
        recruiterId: "r2",
        displayName: "Recruiter r2",
        metricValue: 100,
        denominator: 3,
      },
    ]);
  });

  it("awards co-winners on exact ties deterministically", () => {
    const entries: MonthlyBadgeInputEntry[] = [
      makeEntry({
        recruiterId: "r-b",
        counts: makeCounts({
          calls_count: 120,
          interviews_attended_count: 10,
          interviews_scheduled_count: 12,
          retained_30d_count: 4,
          retention_matured_count: 5,
        }),
        score: 88,
        hasSufficientSample: true,
        previousScore: 78,
      }),
      makeEntry({
        recruiterId: "r-a",
        counts: makeCounts({
          calls_count: 120,
          interviews_attended_count: 10,
          interviews_scheduled_count: 10,
          retained_30d_count: 4,
          retention_matured_count: 5,
        }),
        score: 88,
        hasSufficientSample: true,
        previousScore: 78,
      }),
    ];

    const badges = computeMonthlyBadges(entries, 5);
    expect(badges.filter((b) => b.badgeId === "call_champion").map((b) => b.recruiterId)).toEqual([
      "r-a",
      "r-b",
    ]);
    expect(badges.filter((b) => b.badgeId === "top_interviews").map((b) => b.recruiterId)).toEqual([
      "r-a",
      "r-b",
    ]);
    expect(badges.filter((b) => b.badgeId === "best_retention").map((b) => b.recruiterId)).toEqual([
      "r-a",
      "r-b",
    ]);
    expect(badges.filter((b) => b.badgeId === "top_scorer").map((b) => b.recruiterId)).toEqual([
      "r-a",
      "r-b",
    ]);
    expect(badges.filter((b) => b.badgeId === "most_improved").map((b) => b.recruiterId)).toEqual([
      "r-a",
      "r-b",
    ]);
  });

  it("ignores non-positive deltas and missing previous scores for most_improved", () => {
    const entries: MonthlyBadgeInputEntry[] = [
      makeEntry({ recruiterId: "r1", score: 80, previousScore: 85 }), // -5
      makeEntry({ recruiterId: "r2", score: 75, previousScore: 75 }), // 0
      makeEntry({ recruiterId: "r3", score: 90, previousScore: null }), // no previous
      makeEntry({ recruiterId: "r4", score: null, previousScore: 60 }), // no current
    ];

    const badges = computeMonthlyBadges(entries, 5);
    expect(badges.filter((b) => b.badgeId === "most_improved")).toEqual([]);
  });
});
