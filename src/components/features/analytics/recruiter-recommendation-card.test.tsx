import * as React from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it } from "vitest";
import analyticsAr from "../../../../messages/analytics.ar.json";
import analyticsEn from "../../../../messages/analytics.en.json";
import uiAr from "../../../../messages/ui.ar.json";
import uiEn from "../../../../messages/ui.en.json";
import type { RecruiterRecommendation } from "@/lib/scoring";
import { RecruiterRecommendationCard } from "./recruiter-recommendation-card";

afterEach(() => {
  cleanup();
});

function renderCard(
  props: React.ComponentProps<typeof RecruiterRecommendationCard>,
  locale: "ar" | "en" = "ar",
) {
  const messages = locale === "en" ? { ...uiEn, ...analyticsEn } : { ...uiAr, ...analyticsAr };
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <RecruiterRecommendationCard {...props} />
    </NextIntlClientProvider>,
  );
}

const SAMPLE_RECOMMENDATIONS: RecruiterRecommendation[] = [
  {
    rank: 1,
    recruiterId: "rec-1",
    displayName: "سارة محمود",
    avatarUrl: null,
    familyId: "fam-sales",
    recommendationScore: 86,
    familyScore: 85,
    familySampleCount: 12,
    hasSufficientSample: true,
    isProvisional: false,
    minSample: 5,
    overallScore: 84,
    overallSampleCount: 20,
    activeWorkloadCount: 3,
    reasonCode: "strong_specialist",
  },
  {
    rank: 2,
    recruiterId: "rec-2",
    displayName: "كريم عادل",
    avatarUrl: null,
    familyId: "fam-sales",
    recommendationScore: 72,
    familyScore: 68,
    familySampleCount: 2,
    hasSufficientSample: false,
    isProvisional: true,
    minSample: 5,
    overallScore: 74,
    overallSampleCount: 14,
    activeWorkloadCount: 5,
    reasonCode: "balanced_fit",
  },
  {
    rank: 3,
    recruiterId: "rec-3",
    displayName: "ندى حسن",
    avatarUrl: null,
    familyId: "fam-sales",
    recommendationScore: 44,
    familyScore: null,
    familySampleCount: 0,
    hasSufficientSample: false,
    isProvisional: true,
    minSample: 5,
    overallScore: null,
    overallSampleCount: 0,
    activeWorkloadCount: 1,
    reasonCode: "low_workload_fallback",
  },
  {
    rank: 4,
    recruiterId: "rec-4",
    displayName: "أحمد علي",
    avatarUrl: null,
    familyId: "fam-sales",
    recommendationScore: 30,
    familyScore: null,
    familySampleCount: 0,
    hasSufficientSample: false,
    isProvisional: true,
    minSample: 5,
    overallScore: null,
    overallSampleCount: 0,
    activeWorkloadCount: 12,
    reasonCode: "low_workload_fallback",
  },
];

describe("RecruiterRecommendationCard (E-08)", () => {
  it("renders top 3 recruiters with rank, profile links, scores, sample sizes, workload, and reason pills", () => {
    renderCard({
      familyTitle: "المبيعات",
      recommendations: SAMPLE_RECOMMENDATIONS,
    });

    const card = screen.getByTestId("recruiter-recommendation-card");
    expect(within(card).getByText("أخصائيو التوظيف المقترحون · المبيعات")).toBeTruthy();

    // Default maxItems = 3 hides rank 4
    expect(within(card).getByText("سارة محمود")).toBeTruthy();
    expect(within(card).getByText("كريم عادل")).toBeTruthy();
    expect(within(card).getByText("ندى حسن")).toBeTruthy();
    expect(within(card).queryByText("أحمد علي")).toBeNull();

    // Profile links keep >= 44px touch targets
    const saraLink = within(card).getByRole("link", {
      name: "عرض ملف سارة محمود",
    });
    expect(saraLink.getAttribute("href")).toBe("/profile/rec-1");
    expect(saraLink.className).toContain("min-h-11");

    // Scores & progress bars
    expect(within(card).getByText("86 / 100")).toBeTruthy();
    expect(within(card).getByText("72 / 100")).toBeTruthy();
    expect(within(card).getByText("44 / 100")).toBeTruthy();
    expect(within(card).getAllByRole("progressbar")).toHaveLength(3);

    // Explicit candidate counts (sufficient vs early read)
    expect(within(card).getByText("12 مرشح")).toBeTruthy();
    expect(within(card).getByText("تقييم أولي (2 مرشح)")).toBeTruthy();
    expect(within(card).getByText("تقييم أولي (0 مرشح)")).toBeTruthy();

    // Active workload & reason pills
    expect(within(card).getByText("مرشحون نشطون: 3")).toBeTruthy();
    expect(within(card).getByText("مرشحون نشطون: 5")).toBeTruthy();
    expect(
      within(card).getByText(analyticsAr.analytics.recommendations.reasons.strong_specialist),
    ).toBeTruthy();
    expect(
      within(card).getByText(analyticsAr.analytics.recommendations.reasons.balanced_fit),
    ).toBeTruthy();
    expect(
      within(card).getByText(analyticsAr.analytics.recommendations.reasons.low_workload_fallback),
    ).toBeTruthy();
  });

  it("supports compact mode, custom maxItems, and English locale", () => {
    renderCard(
      {
        familyTitle: "Sales",
        recommendations: SAMPLE_RECOMMENDATIONS,
        maxItems: 2,
        compact: true,
      },
      "en",
    );

    const card = screen.getByTestId("recruiter-recommendation-card");
    expect(card.getAttribute("data-compact")).toBe("true");
    expect(within(card).getByText("Recommended Recruiters · Sales")).toBeTruthy();
    expect(within(card).queryByText("ندى حسن")).toBeNull();
    expect(within(card).getByText("Early read (2 candidates)")).toBeTruthy();
    expect(
      within(card).getByText(analyticsEn.analytics.recommendations.reasons.strong_specialist),
    ).toBeTruthy();
  });

  it("renders empty state with optional action link when recommendations list is empty", () => {
    renderCard({
      recommendations: [],
      emptyActionHref: "/admin/recruiters",
    });

    expect(screen.getByText(analyticsAr.analytics.recommendations.emptyTitle)).toBeTruthy();
    const actionLink = screen.getByRole("link", {
      name: analyticsAr.analytics.recommendations.emptyAction,
    });
    expect(actionLink.getAttribute("href")).toBe("/admin/recruiters");
    expect(actionLink.className).toContain("min-h-11");
  });
});
